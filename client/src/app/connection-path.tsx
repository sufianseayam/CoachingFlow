export function ConnectionPath({ connected }: { connected: boolean }) {
  return (
    <div className="diagram px-2 pb-6 pt-5 sm:px-10 sm:pb-9 sm:pt-8">
      <svg aria-hidden="true" viewBox="0 0 720 185" className="w-full">
        <defs>
          <linearGradient id="mint" x2="0" y2="1">
            <stop stopColor="#fcfffd" />
            <stop offset="1" stopColor="#bce9d6" />
          </linearGradient>
          <linearGradient id="teal">
            <stop stopColor="#72d5b4" />
            <stop offset="0.5" stopColor="#b1efd3" />
            <stop offset="1" stopColor="#4eba9b" />
          </linearGradient>
          <g id="rack" stroke="#164c48" strokeWidth="3.5">
            <rect x="302" y="0" width="116" height="33" rx="9" fill="#68bea2" />
            <rect x="302" y="0" width="116" height="28" rx="9" fill="url(#mint)" />
            <circle cx="319" cy="14" r="4" fill="#158669" stroke="none" />
            <circle cx="332" cy="14" r="4" fill="#f6b94d" stroke="none" />
            <path d="M383 11v6m8-6v6m8-6v6" />
          </g>
          <g id="disk" stroke="#164c48" strokeWidth="3.5">
            <path d="M550 0v30a50 17 0 0 0 100 0V0" fill="url(#teal)" />
            <path d="M562 13v12" stroke="#dcfff2" strokeWidth="4" />
            <circle cx="633" cy="23" r="3.5" fill="#125b50" stroke="none" />
          </g>
          <path id="spark" d="M0-10Q1-1 9 0 1 1 0 10-1 1-9 0-1-1 0-10Z" />
        </defs>
        <g fill="#17624e" opacity=".1">
          <ellipse cx="120" cy="160" rx="79" ry="8" />
          <ellipse cx="360" cy="160" rx="69" ry="8" />
          <ellipse cx="600" cy="160" rx="61" ry="8" />
        </g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <g stroke={connected ? "#299475" : "#8faaa3"} strokeWidth="3">
            <path d="M188 101h114m116 0h132" strokeDasharray="4 8" />
            <path d="m243 94 7 7-7 7m238-14 7 7-7 7" strokeWidth="4" />
          </g>
          {/* Browser */}
          <g stroke="#164c48" strokeWidth="3.5">
            <rect x="56" y="47" width="128" height="97" rx="11" fill="#90ceb9" />
            <rect x="65" y="56" width="110" height="78" rx="5" fill="#fcfffd" />
            <path d="M65 73h110" strokeWidth="2.5" />
            <path d="M76 65h0m8 0h0m8 0h0" strokeWidth="4" />
            <path d="m108 94-11 10 11 9m24-19 11 10-11 9m-8-24-8 29" stroke="#138268" strokeWidth="5" />
            <path d="M44 143h152q0 13-14 13H58q-14 0-14-13Z" fill="url(#mint)" />
            <path d="M108 146h24" />
          </g>
          {/* API */}
          <path d="M302 56l13-19q2-3 8-3h74q6 0 8 3l13 19" fill="#b0ebd2" stroke="#164c48" strokeWidth="3.5" />
          <rect x="311" y="62" width="98" height="78" fill="#164c48" />
          <use href="#rack" y="121" />
          <use href="#rack" y="85" />
          <use href="#rack" y="49" />
          {/* Database */}
          <use href="#disk" y="107" />
          <use href="#disk" y="77" />
          <use href="#disk" y="47" />
          <ellipse cx="600" cy="47" rx="50" ry="17" fill="url(#mint)" stroke="#164c48" strokeWidth="3.5" />
          <path d="M569 47q10-6 29-6" stroke="white" strokeWidth="4" />
        </g>
        <g fill="#efa934">
          <use href="#spark" x="199" y="37" />
          <use href="#spark" x="529" y="142" />
          <circle cx="455" cy="53" r="4" />
        </g>
        <g fill="#63b69e">
          <use href="#spark" x="278" y="128" />
          <use href="#spark" x="672" y="66" />
          <circle cx="36" cy="111" r="4" />
        </g>
      </svg>
      <ol aria-label="Connection path" className="grid grid-cols-3 text-center text-xs font-semibold text-[#365650] sm:text-base">
        <li>Next.js</li>
        <li>Express</li>
        <li>PostgreSQL</li>
      </ol>
    </div>
  );
}
