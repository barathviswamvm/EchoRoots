import { memo, useId } from "react";

// Every edition has a landscape and a small local detail. The central pair
// stays in the safe area of the artwork in both portrait and landscape.
const places: Record<string, string> = {
  en: "Valley trail",
  hi: "Neighbourhood garden",
  ta: "Coastal path",
  te: "Lakeside path",
  kn: "Coffee trail",
  ml: "Backwaters",
  mr: "Monsoon hills",
  bn: "Riverbank",
  gu: "Kite skies",
  pa: "Mustard fields",
  or: "Lagoon shore",
};
export const place = (language: string) => places[language] || places.en;
const each = (n: number) => Array.from({ length: n }, (_, i) => i);
function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-8 0Q22-95 0-164Q36-100 6 0Z" fill="#5a4930" />
      {each(8).map((i) => (
        <g
          key={i}
          transform={`translate(0 -158) rotate(${[-27, 6, 36, 69, 132, 165, 197, 223][i]})`}
        >
          <path
            fill={i % 2 ? "#355e3a" : "#1f513d"}
            d="M0 0Q52-47 102 24L79 10L82 18L69 6L71 13L57 2L60 9L44 0L47 6L28-1L29 4Q15-5 0 0"
          />
          <path
            fill="none"
            stroke="#9fa449"
            strokeWidth="1.2"
            d="M0 0Q48-28 90 15"
          />
        </g>
      ))}
    </g>
  );
}
function Tree({
  x,
  y,
  s = 1,
  pink = false,
}: {
  x: number;
  y: number;
  s?: number;
  pink?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        fill="#634d30"
        d="M-8 0Q3-62-40-90L-5-74L4-115L8-81L40-104Q-6-61 10 0Z"
      />
      <g transform="translate(0 -111)">
        <ellipse rx="64" ry="43" fill={pink ? "#a65337" : "#27543e"} />
        {each(14).map((i) => (
          <circle
            key={i}
            cx={Math.cos(i * 0.8) * 53}
            cy={Math.sin(i * 0.8) * 28}
            r={16 + (i % 6)}
            fill={
              (pink
                ? ["#be5e3d", "#dd7145", "#f28f52"]
                : ["#316c49", "#529251", "#8ca84b"])[i % 3]
            }
          />
        ))}
        <ellipse rx="46" ry="31" cy="-8" fill={pink ? "#e87544" : "#568846"} />
        {each(31).map((i) => (
          <path
            key={i}
            transform={`translate(${-47 + ((i * 31) % 94)} ${-37 + ((i * 13) % 55)}) rotate(${-45 + ((i * 27) % 140)})`}
            d="M0 0q-3-9 10-9Q12-1 0 0"
            fill={pink ? "#ffb858" : "#b9be59"}
          />
        ))}
      </g>
    </g>
  );
}
function Walker({ mom = false }: { mom?: boolean }) {
  return (
    <g
      transform={
        mom ? "translate(286 359)" : "translate(345 355) scale(-1.1 1.1)"
      }
    >
      <ellipse rx="29" ry="6" fill="#844627" opacity=".2" />
      <path
        fill="#853f29"
        d="M-15-45h14l-4 24-11 18h-8l10-20Zm21 2h13l1 38h-9Z"
      />
      <path fill="#282e2a" d="M-24-9l11 3-5 8-10-3ZM8-8h12l5 7Q16 5 7-1Z" />
      {!mom && (
        <path
          fill="#243e40"
          d="M-17-78H20L22-13H7L1-49-4-22-14-6-26-12-16-38Z"
        />
      )}
      <path
        fill="none"
        stroke="#9b5034"
        strokeWidth="8"
        strokeLinecap="round"
        d="M-17-95l-11 28-4 19M16-96l9 28 10 11"
      />
      <path fill="#995238" d="M-6-119H5L8-99H-9Z" />
      <path
        fill={mom ? "#ba3c20" : "#126957"}
        d="M-7-108q8 4 14 0l14 5 6 20-9 5-2 13L-17-63v-16l-11-5 7-19Z"
      />
      {mom ? (
        <g>
          <path fill="#d95023" d="M-17-68Q6-74 16-70L28-16Q-7-10-26-19Z" />
          <path fill="#9d311c" d="M-8-69Q6-74 13-70L20-16H-2L7-58-14-28Z" />
          <path fill="#f9b148" d="M-25-26Q0-17 27-24L28-19Q0-12-26-21Z" />
          <path
            fill="#ffb333"
            d="M-20-104Q-6-82 17-75L20-56Q-3-62-14-80L-19-51-35-58Z"
          />
          <path
            fill="#f38727"
            d="M-16-101Q-2-84 17-77V-66Q-8-79-16-90L-24-53-31-57Z"
          />
          <path
            stroke="#ffd874"
            fill="none"
            strokeWidth="3"
            d="M-34-55l14 5m-15-1 14 5M-34-46l4 1M29-57l5-6"
          />
        </g>
      ) : (
        <g>
          <path fill="#15503f" d="M-15-96l4 26 20-8-20 12 28-5 1 7h-35Z" />
          <path
            stroke="#d9dd9b"
            fill="none"
            strokeWidth="3"
            d="M-26-87l9 4m34 0l9-4"
          />
          <path fill="#f5b648" d="M-8-108q7 6 15 0l3 2q-9 9-20 0Z" />
        </g>
      )}
      <circle cy="-119" r="14" fill="#a05230" />
      <path
        d="M-13-113Q-21-136-3-136Q16-138 14-118L10-118Q8-109-6-109Z"
        fill="#2b302a"
      />
      {mom && (
        <g>
          <circle cx="-9" cy="-120" r="11" fill="#2b302a" />
          <path
            d="M-18-116Q-8-109-2-115"
            stroke="#ffecae"
            fill="none"
            strokeWidth="3"
            strokeDasharray="3 1"
          />
        </g>
      )}
      <circle cx="13" cy="-115" r={mom ? 2.4 : 0} fill="#ffd267" />
    </g>
  );
}
function Detail({ lang }: { lang: string }) {
  if (lang === "ta")
    return (
      <g transform="translate(199 248)">
        <path fill="#fff1c2" d="M-14 0l6-89H8l7 89Z" />
        <path
          fill="#b74028"
          d="M-12-86h24v-6L0-101l-12 9ZM-10-69h20l2 14h-24Zm-1 33h23l2 14h-27Z"
        />
        <path d="M-13-81h26" stroke="#533d31" strokeWidth="3" />
      </g>
    );
  if (lang === "ml")
    return (
      <g transform="translate(198 284)">
        <path fill="#3c4930" d="M-65-14Q-10-6 62-16Q57-1-50 0Z" />
        <path fill="#b86830" d="M-43-11v-15q41-32 78-5l9 18Z" />
        <path fill="#e9bb64" d="M-47-24Q-3-71 39-26Z" />
        <path
          fill="#593b28"
          d="M-32-24h15v11h-15Zm23 0H6v11H-9Zm23 0h15v11H14Z"
        />
      </g>
    );
  if (lang === "bn")
    return (
      <g stroke="#80503a" fill="none" transform="translate(130 218)">
        <path
          strokeWidth="5"
          d="M-47 24H163M-28 36l24-107 18 107M100 36l24-107 18 107"
        />
        <path
          strokeWidth="2"
          d="M-47 24L-4-71 34-20H86L124-71 163 24M-4-71l22 31-6 61 22-41 20 41 11-41 25 41-4-41 20 41-4-61 22-31"
        />
      </g>
    );
  if (lang === "gu")
    return (
      <g>
        {[
          [-22, 0],
          [24, -42],
          [54, -6],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={`translate(${165 + x} ${161 + y}) rotate(${-45 + i * 28})`}
          >
            <path
              d="M0-19L16 0L0 19-16 0Z"
              fill={["#c84727", "#008e87", "#e69613"][i]}
            />
            <path d="M-16 0L0-19V19Z" fill="#fff" opacity=".42" />
            <path d="M0 19q21 4 10 21T24 66" fill="none" stroke="#93482b" />
          </g>
        ))}
      </g>
    );
  if (lang === "or" || lang === "te")
    return (
      <g
        transform={lang === "te" ? "translate(404 270)" : "translate(179 276)"}
      >
        <path d="M-43-11Q1-6 43-13L28 0H-31Z" fill="#673821" />
        <path fill="#ffefca" d="M-41-16L-2-76V-18ZM3-72L28-19H3Z" />
        <path fill="#c5401b" d="M3-72l7 16H3Z" />
      </g>
    );
  if (lang === "mr")
    return (
      <g fill="#4e6656">
        <path d="M132 180v-39h24v9h37v-15h26v40Z" />
        <path d="M144 145v-45" stroke="#624734" strokeWidth="3" />
        <path fill="#d95128" d="M145 103l33 7-25 8 20 8-28 1Z" />
      </g>
    );
  if (lang === "hi")
    return (
      <g transform="translate(178 253)">
        <path
          fill="#d07944"
          d="M-43 0v-51h86V0H32v-33q-13-21-27 0V0H-5v-33q-13-21-27 0V0Z"
        />
        <path d="M-50-50H50L25-62Q25-82 0-94Q-22-84-24-62Z" fill="#963f29" />
        <path d="M-51-49h103M0-94V-99" stroke="#f5c167" strokeWidth="5" />
      </g>
    );
  return (
    <g
      transform={
        lang === "kn" ? "translate(182 231) scale(.75)" : "translate(171 244)"
      }
    >
      <path fill="#ffe5a6" d="M-29 0v-39L0-58 30-39V0Z" />
      <path fill="#d38449" d="M30-39h41V0H30Z" />
      <path d="M-36-37L0-65H46L81-37H27L0-56-26-37Z" fill="#a3462e" />
      <path fill="#1f5143" d="M-8 0v-23H8V0ZM39-29h12v14H39Zm17 0h12v14H56Z" />
    </g>
  );
}
export const HomeLandscape = memo(function HomeLandscape({
  language,
}: {
  language: string;
}) {
  const id = useId();
  const water = ["ml", "bn", "ta", "or", "te"].includes(language);
  const hills = ["en", "mr", "kn", "te"].includes(language);
  const palm = ["ta", "ml", "te", "or"].includes(language);
  const sky =
    language === "mr"
      ? "#accbcd"
      : language === "bn"
        ? "#f2ccb4"
        : language === "kn"
          ? "#bfdece"
          : "#ffe8ba";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 620 452"
      preserveAspectRatio="xMidYMid slice"
      data-region={language}
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#fff6d9" />
          <stop offset=".38" stopColor={sky} />
          <stop offset=".68" stopColor="#ffbd6d" />
        </linearGradient>
        <linearGradient id={id + "water"} x2="0" y2="1">
          <stop stopColor="#f7c67d" />
          <stop offset="1" stopColor="#5ab0a5" />
        </linearGradient>
        <linearGradient id={id + "foot"} x2="0" y2="1">
          <stop stopColor="#305d3b" stopOpacity="0" />
          <stop offset="1" stopColor="#143e33" />
        </linearGradient>
      </defs>
      <path d="M0 0H620V452H0Z" fill={`url(#${id}sky)`} />
      <circle cx="306" cy="168" r="64" fill="#ffdc85" opacity=".75" />
      <circle cx="306" cy="168" r="47" fill="#fffcdb" />
      <path
        fill="#fffcdd"
        opacity=".85"
        d="M32 127Q79 104 100 117Q118 92 160 117L245 127ZM338 149L397 143Q422 121 448 142L536 149Z"
      />
      <g fill="none" stroke="#6e573b" strokeWidth="2" strokeLinecap="round">
        {each(5).map((i) => (
          <path
            key={i}
            transform={`translate(${332 + i * 18} ${109 - i * 5 + 9 * (i % 2)}) scale(${0.45 + i * 0.08})`}
            d="M-11-5Q-1-5 0 0Q3-6 11-6"
          />
        ))}
      </g>
      <path fill="#ecae6b" d="M0 175Q180 215 327 199T620 186V260H0Z" />
      {hills && (
        <g>
          <path
            d="M0 196L132 158L212 167L295 194L426 143L489 155L620 132V254H0Z"
            fill="#a3ae88"
          />
          <path
            d="M0 188L146 159L223 168L340 234L407 202L461 187L620 148V262H0Z"
            fill="#658d72"
          />
        </g>
      )}
      <path d="M0 189Q120 207 208 218T410 213T620 191V269H0Z" fill="#99a556" />
      {each(23).map((i) => (
        <circle
          key={i}
          cx={i * 29}
          cy={244 - ((i * 17) % 21)}
          r={10 + ((i * 13) % 18)}
          fill={i % 2 ? "#769044" : "#527b4c"}
        />
      ))}
      <path
        d="M0 245H620V452H0Z"
        fill={
          water ? `url(#${id}water)` : language === "pa" ? "#f4b62c" : "#b0be4b"
        }
      />
      {water &&
        each(22).map((i) => (
          <path
            key={i}
            d={`M${(i * 71) % 600} ${250 + ((i * 17) % 45)}h${19 + ((i * 3) % 51)}`}
            stroke="#fff4b5"
            opacity=".74"
            strokeWidth="2"
          />
        ))}
      {language === "pa" && (
        <g>
          <path d="M0 247Q255 237 620 251L620 267H0Z" fill="#ec921a" />
          {each(7).map((i) => (
            <path key={i} d={`M${i * 84} 242l-55 55h26Z`} fill="#de8b24" />
          ))}
          {each(132).map((i) => (
            <path
              key={i}
              transform={`translate(${(i * 29) % 620} ${248 + ((i * 7) % 52)})`}
              d="M0 0l-7-8 8 5 4-7 2 9Z"
              fill={i % 2 ? "#ffdc39" : "#fff5a6"}
            />
          ))}
        </g>
      )}
      <Detail lang={language} />
      {palm ? (
        <>
          <Palm x={71} y={300} s={1.08} />
          <Palm x={455} y={254} s={0.75} />
          <Palm x={530} y={277} s={1.05} />
        </>
      ) : (
        <>
          <Tree x={62} y={296} s={1.32} pink={language === "hi"} />
          <Tree x={433} y={248} s={0.75} pink={language === "kn"} />
          <Tree x={522} y={277} s={1.1} />
        </>
      )}
      <path d="M0 271Q120 308 311 301T620 270V452H0Z" fill="#729141" />
      <path
        d="M0 308Q223 307 404 287Q569 270 620 291V294Q437 276 385 307Q350 329 560 452H54Q112 392 295 326Q198 305 0 314Z"
        fill="#ffd58c"
      />
      <path
        d="M110 452Q171 393 298 345Q345 334 411 391Q313 356 282 380Q244 399 204 452Z"
        fill="#f1b770"
      />
      <Walker mom />
      <Walker />
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={side === 1 ? "translate(620 0) scale(-1 1)" : ""}
        >
          <path fill="#22583d" d="M0 287Q80 344 170 354L268 452H0Z" />
          {each(29).map((i) => (
            <g
              key={i}
              transform={`translate(${i * 7} ${304 + i * 4 + ((i * 19) % 38)}) rotate(${-55 + ((i * 37) % 104)})`}
            >
              <path
                fill={i % 2 ? "#708f38" : "#94a946"}
                d="M0 31Q-24-8 1-28Q18 3 0 31Z"
              />
              <path d="M0 32V-16" stroke="#b6b95f" />
            </g>
          ))}
          {each(18).map((i) => (
            <g
              key={i}
              transform={`translate(${i * 13} ${325 + i * 4 + ((i * 23) % 37)}) scale(${0.57 + i * 0.023})`}
            >
              <path d="M0 0v35" stroke="#466f3c" strokeWidth="3" />
              <path
                fill={language === "pa" || i % 3 ? "#ffae22" : "#f5733e"}
                d="M0 0Q-19 3-10-10Q-4-13 0-6Q-2-22 9-15Q15-9 6-4Q23-2 12 6Q8 10 0 0"
              />
              <circle r="4" fill="#fff5a8" />
            </g>
          ))}
        </g>
      ))}
      <path fill={`url(#${id}foot)`} d="M0 368H620V452H0Z" />
    </svg>
  );
});
