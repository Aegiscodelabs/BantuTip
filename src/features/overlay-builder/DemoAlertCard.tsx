import { formatCurrencyIDR, sanitizeDonorText } from '@/lib/utils/format';

export const previewDonation = {
  donorName: 'Aruna Putri',
  amount: 50000,
  message: 'Terus berkarya, komunitas baik!',
};

export function DemoAlertCard({ donorName, amount, message }: typeof previewDonation) {
  return (
    <div className="w-[640px] max-w-full space-y-2 rounded-3xl bg-[#FFD05A] shadow-lg px-6 py-5 text-left text-[#302B24]">
      <p className="text-[15px] font-bold text-[#764923]">DONASI DEMO</p>
      <p className="break-words text-[32px] font-extrabold">{sanitizeDonorText(donorName)} · {formatCurrencyIDR(amount).replace(/\s/g, '')}</p>
      {message && <p className="line-clamp-3 break-words text-[18px]">{sanitizeDonorText(message)}</p>}
    </div>
  );
}
