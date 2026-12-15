type AvailabilityTagProps = {
  status?: string | null;
  className?: string;
};

const AVAILABLE_STYLES = {
  wrapper: 'border-[#2E6B4A] bg-[#173A2B] text-[#86E0A8]',
  dot: 'bg-[#4ADE80]',
};

const SOLD_STYLES = {
  wrapper: 'border-[#8A4A1E] bg-[#3A2416] text-[#F2A65A]',
  dot: 'bg-[#E07A2F]',
};

export function AvailabilityTag({ status, className = '' }: AvailabilityTagProps) {
  const isSold = (status ?? '').trim().toLowerCase() === 'sold';
  const styles = isSold ? SOLD_STYLES : AVAILABLE_STYLES;

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${styles.wrapper} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {isSold ? 'Sold' : 'Available'}
    </span>
  );
}
