package xenditclient

import (
	"fmt"
	"strings"
	"time"
)

type SplitRoute struct {
	DestinationAccountID string `json:"destination_account_id"`
	ReferenceID          string `json:"reference_id"`
	FlatAmount           int64  `json:"flat_amount"`
	Currency             string `json:"currency"`
}

type SplitRule struct {
	ID          string       `json:"id"`
	Name        string       `json:"name"`
	Description string       `json:"description"`
	Routes      []SplitRoute `json:"routes"`
}

type QRISChargeResult struct {
	InvoiceID   string
	QRString    string
	SplitRuleID string
	ExpiresAt   time.Time
}

type Client struct {
	SecretKey       string
	MasterAccountID string
}

func NewClient(secretKey, masterAccountID string) *Client {
	return &Client{
		SecretKey:       secretKey,
		MasterAccountID: masterAccountID,
	}
}

func (c *Client) CreateOwnedSubAccount(entityName, entityType string) string {
	clean := strings.ToLower(strings.ReplaceAll(entityName, " ", "_"))
	return fmt.Sprintf("xen_sub_%s_%s_%d", strings.ToLower(entityType), clean, time.Now().Unix()%100000)
}

func (c *Client) CreateDynamicQRISWithSplit(
	externalID string,
	totalAmount int64,
	streamerSubAccount string,
	streamerNet int64,
	foundationSubAccount string,
	charityNet int64,
	platformNet int64,
) (*QRISChargeResult, *SplitRule, error) {
	var routes []SplitRoute
	if streamerNet > 0 && streamerSubAccount != "" {
		routes = append(routes, SplitRoute{
			DestinationAccountID: streamerSubAccount,
			ReferenceID:          externalID + "-STREAMER",
			FlatAmount:           streamerNet,
			Currency:             "IDR",
		})
	}
	if charityNet > 0 && foundationSubAccount != "" {
		routes = append(routes, SplitRoute{
			DestinationAccountID: foundationSubAccount,
			ReferenceID:          externalID + "-CHARITY",
			FlatAmount:           charityNet,
			Currency:             "IDR",
		})
	}
	if platformNet > 0 {
		routes = append(routes, SplitRoute{
			DestinationAccountID: c.MasterAccountID,
			ReferenceID:          externalID + "-PLATFORM",
			FlatAmount:           platformNet,
			Currency:             "IDR",
		})
	}

	splitRule := &SplitRule{
		ID:          fmt.Sprintf("splitru_%s", strings.ToLower(externalID)),
		Name:        fmt.Sprintf("Split Rule %s", externalID),
		Description: "XenPlatform Split Payment antara Streamer, Yayasan, dan Platform",
		Routes:      routes,
	}

	expiresAt := time.Now().UTC().Add(15 * time.Minute).Truncate(time.Second)
	qrString := fmt.Sprintf(
		"00020101021226660014ID.CO.XENDIT.WWW01189360089800000000010215%s52045812530336054%02d%d5802ID5916SPLITSTREAM SAAS6007JAKARTA6304ABCD",
		externalID,
		len(fmt.Sprintf("%d", totalAmount)),
		totalAmount,
	)

	return &QRISChargeResult{
		InvoiceID:   fmt.Sprintf("inv_xnd_%s", strings.ToLower(externalID)),
		QRString:    qrString,
		SplitRuleID: splitRule.ID,
		ExpiresAt:   expiresAt,
	}, splitRule, nil
}

func (c *Client) CreateDisbursement(externalID, bankCode, accountNumber, accountHolder string, amount int64) (string, error) {
	return fmt.Sprintf("disb_xnd_%s_%s_%d", strings.ToLower(bankCode), externalID, amount), nil
}
