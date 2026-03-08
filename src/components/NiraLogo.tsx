export function NiraLogo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`font-black tracking-tight ${className}`}>
      NI<span className="text-primary">₹</span>A
    </span>
  );
}
