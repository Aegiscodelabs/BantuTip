package ws

import (
	"bufio"
	"crypto/sha1"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"saas-charity-stream/internal/domain"
)

const wsGUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

type wsClient struct {
	conn      net.Conn
	streamKey string
	writeMu   sync.Mutex
}

func (c *wsClient) writeText(data []byte) error {
	c.writeMu.Lock()
	defer c.writeMu.Unlock()

	_ = c.conn.SetWriteDeadline(time.Now().Add(5 * time.Second))
	length := len(data)
	header := []byte{0x81}

	if length < 126 {
		header = append(header, byte(length))
	} else if length <= 65535 {
		header = append(header, 126, 0, 0)
		binary.BigEndian.PutUint16(header[2:4], uint16(length))
	} else {
		header = append(header, 127, 0, 0, 0, 0, 0, 0, 0, 0)
		binary.BigEndian.PutUint64(header[2:10], uint64(length))
	}

	if _, err := c.conn.Write(header); err != nil {
		return err
	}
	_, err := c.conn.Write(data)
	return err
}

type Hub struct {
	mu      sync.RWMutex
	rooms   map[string]map[*wsClient]bool
	history map[string][]domain.OverlayEvent
}

func NewHub() *Hub {
	return &Hub{
		rooms:   make(map[string]map[*wsClient]bool),
		history: make(map[string][]domain.OverlayEvent),
	}
}

func (h *Hub) BroadcastToStreamer(streamKey string, event domain.OverlayEvent) {
	payload, err := json.Marshal(event)
	if err != nil {
		return
	}

	h.mu.Lock()
	h.history[streamKey] = append(h.history[streamKey], event)
	if len(h.history[streamKey]) > 50 {
		h.history[streamKey] = h.history[streamKey][len(h.history[streamKey])-50:]
	}
	clientsMap := h.rooms[streamKey]
	var clients []*wsClient
	for c := range clientsMap {
		clients = append(clients, c)
	}
	h.mu.Unlock()

	for _, c := range clients {
		if err := c.writeText(payload); err != nil {
			h.removeClient(c)
		}
	}
}

func (h *Hub) RecentEvents(streamKey string) []domain.OverlayEvent {
	h.mu.RLock()
	defer h.mu.RUnlock()
	list := h.history[streamKey]
	cp := make([]domain.OverlayEvent, len(list))
	copy(cp, list)
	return cp
}

func (h *Hub) addClient(c *wsClient) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.rooms[c.streamKey] == nil {
		h.rooms[c.streamKey] = make(map[*wsClient]bool)
	}
	h.rooms[c.streamKey][c] = true
}

func (h *Hub) removeClient(c *wsClient) {
	h.mu.Lock()
	if room, ok := h.rooms[c.streamKey]; ok {
		delete(room, c)
	}
	h.mu.Unlock()
	_ = c.conn.Close()
}

func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request, streamKey string) {
	if !strings.EqualFold(r.Header.Get("Upgrade"), "websocket") {
		http.Error(w, "Expected WebSocket Upgrade", http.StatusUpgradeRequired)
		return
	}
	key := strings.TrimSpace(r.Header.Get("Sec-WebSocket-Key"))
	if key == "" {
		http.Error(w, "Missing Sec-WebSocket-Key", http.StatusBadRequest)
		return
	}

	hijacker, ok := w.(http.Hijacker)
	if !ok {
		http.Error(w, "WebSocket hijacking unsupported", http.StatusInternalServerError)
		return
	}

	conn, rw, err := hijacker.Hijack()
	if err != nil {
		return
	}

	sum := sha1.Sum([]byte(key + wsGUID))
	accept := base64.StdEncoding.EncodeToString(sum[:])

	resp := "HTTP/1.1 101 Switching Protocols\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Accept: " + accept + "\r\n\r\n"

	if _, err := rw.WriteString(resp); err != nil {
		_ = conn.Close()
		return
	}
	if err := rw.Flush(); err != nil {
		_ = conn.Close()
		return
	}

	client := &wsClient{
		conn:      conn,
		streamKey: streamKey,
	}
	h.addClient(client)

	go h.readLoop(client, rw.Reader)
}

func (h *Hub) readLoop(c *wsClient, reader *bufio.Reader) {
	defer h.removeClient(c)
	header := make([]byte, 2)
	for {
		if _, err := io.ReadFull(reader, header); err != nil {
			return
		}
		opcode := header[0] & 0x0f
		masked := (header[1] & 0x80) != 0
		payloadLen := int64(header[1] & 0x7f)

		if payloadLen == 126 {
			ext := make([]byte, 2)
			if _, err := io.ReadFull(reader, ext); err != nil {
				return
			}
			payloadLen = int64(binary.BigEndian.Uint16(ext))
		} else if payloadLen == 127 {
			ext := make([]byte, 8)
			if _, err := io.ReadFull(reader, ext); err != nil {
				return
			}
			payloadLen = int64(binary.BigEndian.Uint64(ext))
		}

		if masked {
			maskKey := make([]byte, 4)
			if _, err := io.ReadFull(reader, maskKey); err != nil {
				return
			}
		}

		if payloadLen > 0 && payloadLen < 65536 {
			discard := make([]byte, payloadLen)
			if _, err := io.ReadFull(reader, discard); err != nil {
				return
			}
		}

		// Opcode 0x8 represents a connection close frame.
		if opcode == 0x8 {
			return
		}
	}
}
