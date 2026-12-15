export default function CommunityArt() {
  return <svg aria-hidden="true" viewBox="0 0 340 175" className="hidden w-72 shrink-0 md:block lg:w-80">
    <ellipse cx="171" cy="157" rx="157" ry="9" fill="#d3e3ff"/>
    <circle cx="175" cy="86" r="77" fill="#dbeafe"/>
    <path d="M31 72h15m-7-8v16m248-47h16m-8-8v16" stroke="#609aff" strokeWidth="4" strokeLinecap="round"/>
    <g transform="translate(46 130)">
      <rect width="157" height="26" rx="6" fill="#2148ac"/>
      <path d="M154 5H18a8 8 0 0 0 0 16h136" fill="white"/>
      <rect x="14" y="-27" width="147" height="27" rx="5" fill="#3b82f6"/>
      <path d="M18-22h124a8 8 0 0 1 0 17H18" fill="white"/>
      <path d="M43-16h15v27l-7-6-8 6" fill="#fb923c"/>
    </g>
    <g transform="rotate(-12 125 73)">
      <path d="M80 81V66a45 45 0 0 1 90 0v15" fill="none" stroke="#172f66" strokeWidth="12"/>
      <rect x="70" y="61" width="25" height="40" rx="11" fill="#2563eb"/>
      <rect x="154" y="61" width="25" height="40" rx="11" fill="#2563eb"/>
      <path d="M94 67v27m60-27v27" stroke="#172f66" strokeWidth="9" strokeLinecap="round"/>
    </g>
    <g transform="rotate(11 234 91)">
      <rect x="198" y="33" width="78" height="118" rx="12" fill="#183461"/>
      <rect x="209" y="45" width="55" height="25" rx="4" fill="#b1f2da"/>
      {[0,1,2,3].map(y=>[0,1,2].map(x=><rect key={y*3+x} x={209+x*20} y={79+y*16} width="14" height="10" rx="3" fill={x===2?'#76a9ff':'white'}/>))}
    </g>
    <circle cx="273" cy="124" r="33" fill="#ff9a51"/>
    <path d="M241 118q30 19 63 12m-37 26 12-64m-24 5q21 30-8 47m48-44q-30 15-5 52" stroke="#a44a24" strokeWidth="2.5" fill="none"/>
  </svg>;
}
