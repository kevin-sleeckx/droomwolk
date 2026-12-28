const STARS = [
  { left: '6%', top: '12%', size: 3, delay: '0s', color: '#F4CBB2' },
  { left: '14%', top: '34%', size: 2, delay: '1.8s', color: '#C8B6E2' },
  { left: '22%', top: '18%', size: 2.5, delay: '3.2s', color: '#E8B4BC' },
  { left: '34%', top: '9%', size: 3, delay: '0.7s', color: '#F4CBB2' },
  { left: '46%', top: '26%', size: 2, delay: '2.4s', color: '#C8B6E2' },
  { left: '58%', top: '11%', size: 2.5, delay: '1.2s', color: '#E8B4BC' },
  { left: '68%', top: '22%', size: 3, delay: '3.9s', color: '#F4CBB2' },
  { left: '78%', top: '8%', size: 2, delay: '0.4s', color: '#C8B6E2' },
  { left: '89%', top: '19%', size: 3, delay: '2.1s', color: '#E8B4BC' },
  { left: '94%', top: '38%', size: 2, delay: '4.1s', color: '#F4CBB2' },
  { left: '10%', top: '64%', size: 2.5, delay: '2.9s', color: '#C8B6E2' },
  { left: '85%', top: '72%', size: 2.5, delay: '1.5s', color: '#F4CBB2' },
  { left: '30%', top: '82%', size: 2, delay: '3.6s', color: '#E8B4BC' },
  { left: '70%', top: '88%', size: 2, delay: '0.9s', color: '#C8B6E2' },
];

export function StarfieldBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_top,#2B2340_0%,#1F1B2E_55%,#161222_100%)]"
    >
      {STARS.map((star, index) => (
        <span
          key={index}
          className="animate-soft-twinkle absolute rounded-full"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor: star.color,
            animationDelay: star.delay,
          }}
        />
      ))}
    </div>
  );
}
