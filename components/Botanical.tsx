export default function Botanical({ small = false }: { small?: boolean }) {
  return <svg className={small ? "botanical small" : "botanical"} viewBox="0 0 520 640" fill="none" role="img" aria-label="An original botanical drawing of a bare branch opening into spring leaves">
    <defs><linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#879771"/><stop offset="1" stopColor="#52664a"/></linearGradient><linearGradient id="pale-leaf"><stop stopColor="#b1ba93"/><stop offset="1" stopColor="#7d906b"/></linearGradient></defs>
    <circle cx="267" cy="295" r="203" stroke="#d9d8c9" strokeWidth="0.7" strokeDasharray="2 7"/>
    <circle cx="267" cy="295" r="150" fill="#e8e9dc" opacity=".33"/>
    <path d="M254 585C263 511 260 450 279 380C296 309 298 252 282 181C275 148 279 121 291 88" stroke="#68664e" strokeWidth="3.5" strokeLinecap="round"/>
    <g stroke="#77745b" strokeWidth="2" strokeLinecap="round"><path d="M261 530C226 492 196 469 165 443L119 420M196 469L181 423L166 402M274 406C225 384 195 344 170 301L143 264M196 344L156 335L136 320M291 320C333 292 352 263 368 225L389 198M352 263L390 252M291 251C257 221 233 199 213 163L201 126M233 199L200 191M284 184C320 167 333 145 347 112M280 144L263 112"/><path d="M263 482C305 463 341 433 362 397M315 450L355 452M279 379C315 374 350 355 378 331M340 355L349 324"/></g>
    <g className="growing-leaves" stroke="#657455" strokeWidth=".7">
      <path d="M293 310C291 265 317 235 348 229C348 264 332 293 293 310Z" fill="url(#leaf)"/><path d="M293 310L335 246" stroke="#d1d5b2"/><path d="M310 285L310 263M319 271L336 265"/>
      <path d="M285 268C246 264 218 241 219 207C252 211 279 232 285 268Z" fill="url(#pale-leaf)"/><path d="M285 268L229 218" stroke="#d1d5b2"/>
      <path d="M287 203C291 166 315 150 339 153C329 182 312 198 287 203Z" fill="url(#leaf)"/><path d="M287 203L328 163" stroke="#d1d5b2"/>
      <path d="M281 163C251 146 245 121 252 98C277 112 287 134 281 163Z" fill="url(#pale-leaf)"/><path d="M281 163L257 109" stroke="#d1d5b2"/>
      <path d="M287 105C278 76 290 50 310 39C318 65 308 89 287 105Z" fill="url(#leaf)"/><path d="M287 105L306 53" stroke="#d1d5b2"/>
      <path d="M348 266C353 231 375 217 400 219C390 247 375 264 348 266Z" fill="url(#pale-leaf)"/><path d="M348 266L389 230" stroke="#d1d5b2"/>
      <path d="M367 228C353 204 357 179 374 164C390 189 385 210 367 228Z" fill="url(#leaf)"/><path d="M367 228L373 178" stroke="#d1d5b2"/>
      <path d="M227 191C202 175 196 152 205 133C227 147 237 169 227 191Z" fill="url(#leaf)"/><path d="M227 191L208 143" stroke="#d1d5b2"/>
      <path d="M346 114C342 93 353 76 370 70C372 91 362 107 346 114Z" fill="url(#pale-leaf)"/><path d="M346 114L364 80" stroke="#d1d5b2"/>
      <path d="M277 383C259 357 261 334 279 316C296 340 293 362 277 383Z" fill="url(#pale-leaf)"/><path d="M277 383L280 329" stroke="#d1d5b2"/>
      <path d="M341 354C355 328 377 320 396 326C381 350 363 360 341 354Z" fill="url(#leaf)"/><path d="M341 354L386 331" stroke="#d1d5b2"/>
    </g>
    <g fill="#b77d5b"><ellipse cx="166" cy="402" rx="3" ry="6" transform="rotate(-28 166 402)"/><ellipse cx="362" cy="397" rx="3" ry="6" transform="rotate(33 362 397)"/><ellipse cx="389" cy="198" rx="3" ry="6" transform="rotate(35 389 198)"/><ellipse cx="143" cy="264" rx="3" ry="6" transform="rotate(-30 143 264)"/></g>
    <g stroke="#a4a58e" strokeWidth=".7"><path d="M124 195H184L208 214"/><path d="M362 411L396 435H447"/><path d="M224 563H304"/></g>
    <g fill="#8b8c77" fontSize="10" fontFamily="monospace"><text x="92" y="188">a new leaf</text><text x="397" y="450">not yet.</text><text x="248" y="610">01.</text></g>
  </svg>;
}
