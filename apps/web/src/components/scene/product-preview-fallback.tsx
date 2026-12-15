export function ProductPreviewFallback() {
  return <svg aria-hidden="true" className="product-preview-fallback" viewBox="0 0 600 440" fill="none">
    <defs>
      <linearGradient id="preview-metal" x1="0" y1="0" x2="0.8" y2="1">
        <stop stopColor="#d4d8e4" /><stop offset=".48" stopColor="#8e98ab" /><stop offset="1" stopColor="#535b70" />
      </linearGradient>
      <linearGradient id="preview-edge" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#b9bfd0" /><stop offset="1" stopColor="#596276" />
      </linearGradient>
      <linearGradient id="preview-glass" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fff" stopOpacity=".96" /><stop offset="1" stopColor="#e7def9" stopOpacity=".94" />
      </linearGradient>
      <radialGradient id="preview-shadow">
        <stop stopColor="#34304d" stopOpacity=".32" /><stop offset="1" stopColor="#34304d" stopOpacity="0" />
      </radialGradient>
      <pattern id="preview-keys" width="15" height="10" patternUnits="userSpaceOnUse">
        <rect x="1" y="1" width="13" height="8" rx="1.5" fill="#4b5060" />
        <path d="M4 4h3" stroke="#a7adbe" strokeWidth=".7" />
      </pattern>
    </defs>
    <ellipse cx="315" cy="356" rx="246" ry="47" fill="url(#preview-shadow)" />
    <g transform="translate(32 80) rotate(-10 75 95)">
      <rect x="4" y="5" width="142" height="181" rx="5" fill="#b3acc6" opacity=".45" />
      <rect width="142" height="181" rx="5" fill="#fbf9f4" />
      <rect x="12" y="14" width="23" height="23" rx="5" fill="#ded4ef" />
      <path d="M43 20h70M43 28h49M12 46h118" stroke="#9788b0" strokeWidth="2" />
      {[60, 96, 132].map(y => <g key={y}>
        <path d={"M12 " + y + "h47"} stroke="#7055a5" strokeWidth="3" />
        <path d={"M12 " + (y+9) + "h112 M12 " + (y+15) + "h102 M12 " + (y+21) + "h86"} stroke="#d2cbdc" strokeWidth="2.5" />
      </g>)}
    </g>
    <g transform="matrix(1 .08 -.06 1 132 68)">
      <rect x="-3" y="-3" width="342" height="218" rx="9" fill="#778092" />
      <rect width="336" height="212" rx="7" fill="#242331" />
      <rect x="8" y="9" width="320" height="194" rx="3" fill="#f6f4fb" />
      <path d="M11 9h61v194H11a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3" fill="#29243e" />
      <rect x="16" y="19" width="15" height="15" rx="4" fill="#805ce0" />
      <text x="19" y="30" fill="white" fontSize="10" fontWeight="bold">N</text>
      <text x="35" y="30" fill="white" fontSize="9" fontWeight="bold">negu.ai</text>
      <path d="M17 52h39 M17 67h39 M17 82h39" stroke="#8c829e" strokeWidth="3" strokeLinecap="round" />
      <rect x="13" y="60" width="52" height="13" rx="3" fill="#684caa" opacity=".7" />
      <text x="85" y="30" fill="#7554b7" fontSize="8" fontWeight="bold" letterSpacing=".7">WORKSPACE PREVIEW</text>
      <text x="85" y="49" fill="#2e2841" fontSize="17" fontWeight="bold">Resume overview</text>
      <text x="85" y="63" fill="#6b647b" fontSize="9">A clearer view of your experience</text>
      <rect x="85" y="76" width="229" height="111" rx="7" fill="white" />
      <rect x="95" y="86" width="24" height="24" rx="5" fill="#e7dcfa" />
      <path d="M102 93h10v13h-10z" fill="#805ed0" />
      <text x="126" y="97" fill="#302842" fontSize="10" fontWeight="bold">Professional resume</text>
      <text x="126" y="108" fill="#6b647b" fontSize="8">Source document · Preview</text>
      <path d="M95 119h208" stroke="#ebe6f2" />
      <text x="95" y="134" fill="#302842" fontSize="10" fontWeight="bold">Experience</text>
      <path d="M95 144h190 M95 151h174 M95 158h194 M95 165h137" stroke="#e2dceb" strokeWidth="3" strokeLinecap="round" />
      <circle cx="168" cy="4" r="1.5" fill="#737589" />
    </g>
    <path d="M116 278l337 27 81 47-350-27z" fill="url(#preview-metal)" stroke="#aeb6c7" />
    <path d="M184 325l350 27-2 7-349-27-67-47v-7z" fill="url(#preview-edge)" />
    <g transform="matrix(1 .08 1 .61 127 280)">
      <rect width="307" height="48" rx="4" fill="#353847" />
      <rect x="3" y="2" width="301" height="44" rx="3" fill="url(#preview-keys)" />
      <rect x="107" y="50" width="91" height="20" rx="3" fill="#8d96a8" stroke="#697387" strokeWidth=".8" />
    </g>
    <g transform="translate(406 241) rotate(7 68 43)">
      <rect x="3" y="5" width="145" height="91" rx="9" fill="#625486" opacity=".19" />
      <rect width="145" height="91" rx="9" fill="url(#preview-glass)" stroke="white" strokeOpacity=".85" />
      <text x="11" y="17" fontSize="8" fontWeight="bold" fill="#7354b4" letterSpacing=".6">ATS PREVIEW</text>
      <text x="11" y="34" fontSize="12" fontWeight="bold" fill="#302640">Evidence review</text>
      {["Structure", "Keywords", "Readability"].map((label, i) => <g key={label}>
        <text x="11" y={48+i*13} fontSize="7.5" fill="#514661">{label}</text>
        <rect x="65" y={43+i*13} width="68" height="4" rx="2" fill="#ded4ee" />
        <rect x="65" y={43+i*13} width={[48,37,55][i]} height="4" rx="2" fill="#8867cf" />
      </g>)}
    </g>
  </svg>;
}