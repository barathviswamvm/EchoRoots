// Story-specific details for the fictional collection. Personal recordings
// use only the motif chosen by the walker or the text analysis.
const scenery: Record<string, string[]> = {
  en: ["bakery", "gate", "ducks"],
  hi: ["cycle", "cricket", "cart"],
  ta: ["bus", "track", "cart"],
  te: ["kite", "mango", "fair"],
  kn: ["books", "cart", "lamp"],
  ml: ["boat", "gate", "bakery"],
  mr: ["boat", "basket", "cycle"],
  bn: ["train", "kite", "fair"],
  gu: ["fair", "kite", "basket"],
  or: ["track", "boat", "basket"],
  pa: ["basket", "fair", "flowers"],
};
const numbers = (n: number) => Array.from({ length: n }, (_, i) => i);
export function ChildhoodDetail({ scene }: { scene: string }) {
  const [lang, id] = scene.split("-");
  const kind = scenery[lang]?.[Number(id)];
  const wheels = (x: number, y: number, r: number) => (
    <g transform={"translate(" + x + " " + y + ")"}>
      <circle
        r={r}
        fill="#bae0d5"
        fillOpacity=".35"
        stroke="#203d38"
        strokeWidth="5"
      />
      {numbers(6).map((i) => (
        <path
          key={i}
          transform={"rotate(" + i * 30 + ")"}
          d={"M-" + r + " 0H" + r}
          stroke="#6f5135"
          strokeWidth="1.4"
        />
      ))}
    </g>
  );
  const awning = (
    <g>
      {numbers(8).map((i) => (
        <path
          key={i}
          transform={"translate(" + i * 22 + " 0)"}
          fill={i % 2 ? "#fff0bb" : "#c95832"}
          d="M0 0h22v30q-11 14-22 0Z"
        />
      ))}
    </g>
  );
  if (kind === "bakery" || kind === "cart")
    return (
      <g transform="translate(52 167)">
        <ellipse cx="93" cy="134" rx="96" ry="8" fill="#3f4125" opacity=".24" />
        <path d="M13 14H163V117H13Z" fill="#864d29" />
        <path d="M19 32H157V91H19Z" fill="#ffc652" />
        <g fill="#ffef98">
          {[42, 86, 128].map((x) => (
            <g key={x}>
              <circle cx={x} cy="48" r="21" opacity=".5" />
              <circle cx={x} cy="48" r="8" />
            </g>
          ))}
        </g>
        {numbers(5).map((i) => (
          <g key={i} transform={"translate(" + (34 + i * 27) + " 81)"}>
            <ellipse rx="13" ry="9" fill="#be6222" />
            <ellipse cy="-3" rx="13" ry="7" fill="#f49b39" />
            <path d="M-5 0l3-6m3 6 3-6" stroke="#fff2ae" strokeWidth="2" />
          </g>
        ))}
        <path d="M8 89H168V98H8Z" fill="#512f23" />
        <path d="M24 0L0 0L17-15H159L176 0Z" fill="#963921" />
        {awning}
        {kind === "cart" ? (
          <>
            {wheels(37, 118, 17)}
            {wheels(139, 118, 17)}
          </>
        ) : (
          <path d="M11 114H165V124H11Z M2 124H174V134H2Z" fill="#ebc18a" />
        )}
      </g>
    );
  if (kind === "gate")
    return (
      <g transform="translate(60 170)">
        <path
          d="M0 136V16H160V136"
          fill="none"
          stroke="#286083"
          strokeWidth="13"
        />
        <path d="M-12 16L82-20L175 16Z" fill="#173e5d" />
        <path d="M0 43H160M0 120H160" stroke="#174f76" strokeWidth="8" />
        {numbers(9).map((i) => (
          <path
            key={i}
            d={"M" + (i * 16 + 16) + " 32v101"}
            stroke="#3c7f9a"
            strokeWidth="6"
          />
        ))}
        <g transform="translate(435 48) rotate(12)">
          <path
            d="M0-50V80q0 28-16 5"
            stroke="#633c2d"
            fill="none"
            strokeWidth="5"
          />
          <path
            d="M-74 12Q-64-44 0-44Q64-44 74 12Q48-3 27 12Q0-3-27 12Q-48-3-74 12"
            fill="#d5542d"
          />
          <path d="M-27 12Q-26-30 0-44Q26-30 27 12Q0-3-27 12" fill="#ffbc4e" />
        </g>
      </g>
    );
  if (kind === "ducks" || kind === "boat")
    return (
      <g transform="translate(429 270)">
        {kind === "ducks" ? (
          [1, 0.78, 0.6].map((k, i) => (
            <g
              key={i}
              transform={
                "translate(" + i * 44 + " " + i * 8 + ") scale(" + k + ")"
              }
            >
              <path
                d="M-21 7Q-14 23 15 14L23 1Q12 7 5 4L-11 0Z"
                fill="#fff7cc"
              />
              <circle cx="-14" cy="0" r="10" fill="#ffefb2" />
              <circle cx="-17" cy="-2" r="2" fill="#143536" />
              <path d="M-21-2L-33 1L-21 4" fill="#ea6822" />
            </g>
          ))
        ) : (
          <path d="M0 0l75 5 32-4-16 18-70-4ZM45-42L6-4l57 3Z" fill="#fff7d6" />
        )}
      </g>
    );
  if (kind === "kite" || kind === "fair")
    return (
      <g transform="translate(514 38) rotate(19)">
        <path
          d="M0 0L51 44L0 95L-51 44Z"
          fill="#ffdc39"
          stroke="#b94918"
          strokeWidth="3"
        />
        <path d="M0 0V95L51 44Z" fill="#f47e21" />
        <path
          d="M-51 44Q0 15 51 44M0 95C0 192 52 124 0 253"
          stroke="#763322"
          strokeWidth="2"
          fill="none"
        />
        <path d="M-20 126L20 106V126L-20 106Z" fill="#be422b" />
      </g>
    );
  if (kind === "cycle")
    return (
      <g transform="translate(91 277)">
        {wheels(0, 0, 36)}
        {wheels(124, 0, 36)}
        <g fill="none" stroke="#a63c24" strokeWidth="6" strokeLinejoin="round">
          <path d="M0 0L39-51L57 0Z M57 0L105-51H39M124 0L101-70H126M33-70L41-48" />
          <path d="M19-71H48" stroke="#33231e" strokeWidth="9" />
        </g>
      </g>
    );
  if (kind === "cricket" || kind === "track")
    return (
      <g transform="translate(91 271)">
        <path
          d="M-13 62L85-4M28 66L126-2M-26 42H145"
          stroke="#fff5ce"
          strokeWidth="5"
          fill="none"
        />
        {kind === "cricket" ? (
          <>
            {numbers(3).map((i) => (
              <rect
                key={i}
                x={54}
                y={19 - 17 * i}
                rx={3}
                width="51"
                height="15"
                fill="#aa4721"
                stroke="#6c3829"
                strokeWidth="2"
              />
            ))}
            <circle cx="3" cy="19" r="12" fill="#be3820" />
            <path
              d="M-2 9q-9 9 4 22"
              stroke="white"
              strokeWidth="2"
              fill="none"
            />
          </>
        ) : (
          <>
            <path d="M63 42V-91" stroke="#53341e" strokeWidth="5" />
            <path d="M65-90L141-69L65-44Z" fill="#db512c" />
          </>
        )}
      </g>
    );
  if (kind === "bus" || kind === "train")
    return (
      <g transform="translate(49 188)">
        <rect
          width="188"
          height="83"
          rx="15"
          fill={kind === "bus" ? "#c4492a" : "#285875"}
        />
        <rect x="0" y="47" width="188" height="11" fill="#ffe8ac" />
        {numbers(6).map((i) => (
          <rect
            key={i}
            x={8 + i * 29}
            y={10}
            rx={4}
            width="24"
            height="32"
            fill="#8cc5be"
            stroke="#113d3b"
            strokeWidth="3"
          />
        ))}
        {wheels(40, 84, 15)}
        {wheels(149, 84, 15)}
      </g>
    );
  if (kind === "lamp")
    return (
      <g transform="translate(146 280)">
        <path d="M-46 0Q0 72 46 0Z" fill="#a54824" />
        <path
          d="M0 0Q-27-17 5-56Q37-21 0 0"
          fill="#ffcd3c"
          stroke="#fff2bb"
          strokeWidth="6"
        />
      </g>
    );
  if (kind === "books")
    return (
      <g transform="translate(80 290)">
        {["#722a24", "#224f5a", "#954f13"].map((c, i) => (
          <g
            key={i}
            transform={"translate(" + (i % 2) * 14 + " " + -i * 25 + ")"}
          >
            <rect
              width="110"
              height="22"
              rx="7"
              fill="#fff6da"
              stroke={c}
              strokeWidth="5"
            />
          </g>
        ))}
      </g>
    );
  return (
    <g transform="translate(100 273)">
      {numbers(9).map((i) => (
        <circle
          key={i}
          cx={i * 9}
          cy={(i % 3) * -12}
          r="14"
          fill={kind === "flowers" ? "#fff3b9" : i % 2 ? "#ef972d" : "#ffc341"}
        />
      ))}
      <path
        d="M-22-1H96L77 44H-3Z"
        fill="#ad5c2a"
        stroke="#f6c576"
        strokeWidth="6"
      />
    </g>
  );
}
