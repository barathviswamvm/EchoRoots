import { memo, useId } from "react";

// Hand-drawn courtyard. Deterministic scatter keeps leaf clusters in place
// between server rendering and hydration, and when a new flower arrives.
const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const scatter = (i: number) =>
  Math.abs(Math.sin(i * 74.128 + 2.64) * 517.344) % 1;

export function Blossom({ open = true }: { open?: boolean }) {
  return (
    <svg viewBox="-25 -25 50 50" aria-hidden="true">
      {times(7).map((i) => (
        <path
          key={i}
          transform={`rotate(${(i * 360) / 7})`}
          fill={open ? "#fffcdd" : "none"}
          stroke={open ? "#e9daaa" : "#c0d5bf"}
          strokeWidth="1.2"
          d="M0 0Q-14 -8 -5 -19L0 -23Q10 -22 8 -13Q7 -5 0 0"
        />
      ))}
      <circle r="5" fill={open ? "#f2a432" : "#a1b7a1"} />
      <circle cx="-1.2" cy="-1.3" r="2.3" fill="#ffda66" />
    </svg>
  );
}

function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path fill="#785636" d="M-12 0Q23 -71 3 -177L9 -175Q34 -73 7 0Z" />
      {times(7).map((i) => (
        <g
          key={i}
          transform={`translate(6 -171) rotate(${[-13, 29, 54, -48, -99, -158, 108][i]}) scale(${0.72 + 0.33 * scatter(i)})`}
        >
          <path
            fill={i % 2 ? "#225e41" : "#316e3e"}
            d="M0 0Q66 -46 124 31L104 18L101 23L89 11L94 23L74 5L80 17L62 3L66 12L51 4L56 16L36 4L40 14Q21 7 0 0Z"
          />
          <path
            fill="none"
            stroke="#90aa4d"
            strokeWidth="2"
            d="M0 0Q61 -21 105 13"
          />
        </g>
      ))}
    </g>
  );
}
function Crown({
  x,
  y,
  s,
  shade = 0,
  fruit = false,
}: {
  x: number;
  y: number;
  s: number;
  shade?: number;
  fruit?: boolean;
}) {
  const colors =
    shade === 1
      ? ["#15503c", "#286244", "#437a3e", "#739743"]
      : shade === 2
        ? ["#3e7738", "#6f9535", "#98a839", "#c3bd48"]
        : ["#24563a", "#3b793a", "#629135", "#9fb349"];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="9" rx="69" ry="53" fill={colors[0]} />
      {times(12).map((i) => (
        <circle
          key={i}
          cx={Math.cos(i * 0.524) * 55}
          cy={Math.sin(i * 0.524) * 40}
          r={17 + scatter(i) * 12}
          fill={colors[i < 6 ? 0 : 1]}
        />
      ))}
      <ellipse cx="-7" cy="-8" rx="66" ry="46" fill={colors[1]} />
      {times(8).map((i) => (
        <ellipse
          key={i}
          cx={-57 + i * 14}
          cy={-25 + 13 * Math.cos(i * 0.85)}
          rx={17 + scatter(i) * 12}
          ry={15 + scatter(i + 1) * 9}
          fill={colors[2]}
        />
      ))}
      {times(26).map((i) => (
        <path
          key={i}
          d="M0 0Q-13 2 -16 -11Q-3 -13 0 0"
          transform={`translate(${-66 + scatter(i) * 117} ${i < 14 ? -58 + scatter(i + 22) * 39 : -21 + scatter(i + 22) * 61}) rotate(${Math.round(scatter(i + 7) * 85) - 45}) scale(${0.3 + scatter(i + 3) * 0.58})`}
          fill={colors[i < 14 ? 3 : 2]}
        />
      ))}
      {fruit && (
        <g fill="#fabc39" stroke="#804a22" strokeWidth=".75">
          {[-42, -19, 32, 44].map((n, i) => (
            <g key={n} transform={`translate(${n} ${[16, 35, 16, 28][i]})`}>
              <path d="M0 0v8" stroke="#304a29" strokeWidth="2" />
              <path d="M0 6C-9 6 -8 24 0 28C4 19 13 11 0 6" />
              <path
                d="M-3 12l1 -2"
                stroke="#ffe190"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

function JasmineBush({
  x,
  y,
  s,
  stage,
}: {
  x: number;
  y: number;
  s: number;
  stage: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="2" rx="68" ry="9" fill="#264e24" opacity=".54" />
      {times(stage === 1 ? 1 : stage === 2 ? 4 : 9).map((i) => (
        <g
          key={i}
          transform={`rotate(${[0, -26, 37, -49, 79, -69, 18, 56, -13][i]}) scale(${1 - scatter(i) * 0.34})`}
        >
          <path
            d="M0 0Q-8 -44 0 -74"
            fill="none"
            stroke="#38642b"
            strokeWidth="4"
          />
          {times(3).map((j) => (
            <g
              key={j}
              transform={`translate(-2 ${-15 - j * 20}) scale(${1 - j * 0.09})`}
            >
              <path d="M0 0Q-23 5 -34 -26Q-4 -30 0 0" fill="#306536" />
              <path d="M0 1Q22 6 30 -29Q2 -28 0 1" fill="#508235" />
              <path
                d="M-27 -21L0 0L23 -21"
                fill="none"
                stroke="#b1bc60"
                strokeWidth="1.5"
              />
            </g>
          ))}
          {stage >= 2 && (
            <g transform="translate(0 -78)">
              {times(7).map((n) => (
                <ellipse
                  key={n}
                  cy="-7"
                  rx="4"
                  ry="8"
                  transform={`rotate(${(n * 360) / 7})`}
                  fill="#fffad9"
                  stroke="#f1dbab"
                  strokeWidth="0.6"
                />
              ))}
              <circle r="4" fill="#ffae3a" />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

function Landscape({ stage }: { stage: number }) {
  const id = useId().replaceAll(":", "");
  const url = (name: string) => `url(#${id + name})`;
  return (
    <svg
      className="plotArt"
      viewBox="0 0 1000 490"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#f5ac71" />
          <stop offset=".44" stopColor="#ffde95" />
          <stop offset="1" stopColor="#fff7cd" />
        </linearGradient>
        <linearGradient id={id + "grass"} x2=".3" y2=".8">
          <stop stopColor="#eed361" />
          <stop offset=".4" stopColor="#a8b046" />
          <stop offset="1" stopColor="#45703c" />
        </linearGradient>
        <linearGradient id={id + "water"} x2="0" y2="1">
          <stop stopColor="#abc68d" />
          <stop offset="1" stopColor="#399085" />
        </linearGradient>
        <radialGradient id={id + "halo"}>
          <stop stopColor="#fffcc1" />
          <stop offset="1" stopColor="#fff6ae" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={id + "tile"}
          patternUnits="userSpaceOnUse"
          width="13"
          height="10"
          patternTransform="skewX(-29)"
        >
          <rect width="13" height="10" fill="#ac4425" />
          <path d="M2 0V8H13" strokeWidth="2.7" stroke="#d36a31" fill="none" />
        </pattern>
      </defs>
      <rect width="1000" height="490" fill={url("sky")} />
      <circle cx="387" cy="136" r="193" fill={url("halo")} />
      <circle cx="387" cy="136" r="62" fill="#fff9d3" />
      <g fill="#fff5c7" opacity=".74">
        <path d="M30 98H328Q320 88 271 88Q243 56 198 71Q150 42 115 82Q66 79 30 98" />
        <path d="M439 72H731Q681 48 648 56Q601 15 547 54Q506 49 439 72" />
        <path d="M285 153H531Q488 149 439 149Q372 129 285 153" />
      </g>
      <path
        d="M0 194Q184 112 288 183T472 189Q594 90 769 169T1000 143V285H0"
        fill="#dc9957"
      />
      <path
        d="M0 200Q179 132 320 201Q395 240 539 192Q688 153 835 187Q956 214 1000 155V292H0"
        fill="#a19c5c"
      />
      <path
        d="M0 234Q99 169 250 222Q444 263 552 220T1000 179V302H0"
        fill="#698c56"
      />
      <g opacity=".8" fill="#40774c">
        {times(60).map((i) => (
          <circle
            key={i}
            cx={i * 17}
            cy={250 - 21 * scatter(i)}
            r={13 + scatter(i + 2) * 24}
          />
        ))}
      </g>
      <rect y="247" width="1000" height="108" fill={url("water")} />
      <g fill="#fce4a0">
        {times(29).map((i) => (
          <ellipse
            key={i}
            cx={392 + (scatter(i) - 0.5) * 177}
            cy={249 + scatter(i + 12) * 84}
            rx={4 + scatter(i + 9) * 36}
            ry="1.6"
          />
        ))}
      </g>
      <Palm x={80} y={275} s={1.34} />
      <Palm x={149} y={270} s={0.87} />
      <Palm x={891} y={286} s={1.12} />
      <Palm x={961} y={286} s={1.6} />
      <path
        fill={url("grass")}
        d="M0 267Q204 256 352 323Q690 225 1000 255V490H0Z"
      />
      <g transform="translate(130 180)">
        <rect x="8" y="46" width="174" height="88" fill="#f2cb78" />
        <path fill="#a86232" d="M8 46H182V89L8 111Z" />
        <rect x="81" y="78" width="33" height="56" fill="#502f20" />
        {[27, 137].map((n) => (
          <g key={n}>
            <rect x={n} y="84" width="28" height="30" fill="#753b22" />
            <path d={`M${n + 13} 84v30`} stroke="#e29d54" strokeWidth="2" />
          </g>
        ))}
        <path d="M-17 67L25 9H162L208 67Z" fill={url("tile")} />
        <path
          d="M24 9H162M-17 67H207"
          stroke="#73331f"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {[6, 63, 127, 182].map((n) => (
          <path key={n} stroke="#62361f" strokeWidth="6" d={`M${n} 70v64`} />
        ))}
        <path d="M-5 134H190" stroke="#8d4422" strokeWidth="10" />
      </g>
      <path
        d="M217 315C194 409 594 324 502 490H728C650 299 251 385 249 315Z"
        fill="#e8bb69"
      />
      <path
        d="M248 319C254 373 582 323 658 457"
        fill="none"
        stroke="#ffea98"
        strokeWidth="5"
      />
      <ellipse cx="584" cy="428" rx="73" ry="13" fill="#f6d38a" />
      <g
        stroke="#78572d"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        className="gardenBirds"
      >
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            transform={`translate(${370 + 42 * i} ${52 + [7, 25, 0][i]}) scale(${[0.62, 1, 0.74][i]})`}
            d="M-19 -6Q-7 -9 0 3Q5 -10 19 -9"
          />
        ))}
      </g>
      <g>
        {times(80).map((i) => (
          <path
            key={i}
            transform={`translate(${i * 12.6} ${338 + scatter(i) * 162})`}
            d="M0 0l-4 -8L2 -2L9 -10L5 0"
            fill={i % 2 ? "#f4d661" : "#447536"}
            opacity=".62"
          />
        ))}
      </g>
      <Crown x={43} y={337} s={1.1} shade={1} />
      <Crown x={115} y={353} s={0.7} />
      <Crown x={888} y={326} s={1.15} shade={2} />
      <Crown x={995} y={344} s={1.5} shade={1} />
      <ellipse
        cx="673"
        cy="362"
        rx="151"
        ry="29"
        fill="#537536"
        opacity=".56"
      />
      {stage === 0 ? (
        <g transform="translate(604 332)">
          <ellipse cy="39" rx="65" ry="9" fill="#5c5a2e" opacity=".7" />
          <path d="M-42 0H42L28 41H-28Z" fill="#ad482a" />
          <rect x="-49" y="-8" width="98" height="13" rx="4" fill="#d66631" />
          <ellipse cy="-7" rx="45" ry="6" fill="#673e25" />
          <path
            d="M-34 16l11 8l11 -8l11 8l11 -8l11 8l11 -8"
            stroke="#ffd382"
            strokeWidth="3"
            fill="none"
          />
          <path d="M0 -19V-67" stroke="#9a602d" strokeWidth="5" />
          <path
            fill="#fcf3cb"
            stroke="#b16a38"
            strokeWidth="3"
            d="M-41 -104h82v41h-82z"
          />
          <path
            d="M0 -70Q-29 -74 -26 -93Q-3 -94 0 -70Q1 -97 27 -96Q25 -74 0 -70"
            fill="#508537"
          />
        </g>
      ) : (
        <JasmineBush
          x={stage < 4 ? 628 : 520}
          y={381}
          s={stage < 3 ? 1 : 1.38}
          stage={stage}
        />
      )}
      {stage >= 4 ? (
        <g
          transform={
            stage === 6
              ? "translate(679 351) scale(1.2)"
              : "translate(679 351) scale(.91)"
          }
        >
          <path
            d="M-64 13Q-7 0 -21 -107L-102 -172L-13 -133L16 -239L17 -142L108 -196L34 -104Q13 -14 67 13Z"
            fill="#6b4224"
          />
          <path
            d="M-28 4Q9 -21 -1 -104L-55 -139M14 -110Q41 -160 72 -166"
            stroke="#99602b"
            strokeWidth="8"
            fill="none"
          />
          {stage === 6 &&
            [-101, -73, 73, 103].map((n) => (
              <path
                key={n}
                d={`M${n} -137q10 70 0 134`}
                fill="none"
                stroke="#7b5229"
                strokeWidth="6"
              />
            ))}
          <Crown x={98} y={-162} s={1.04} shade={1} fruit />
          <Crown x={-108} y={-155} s={1} fruit />
          <Crown x={-41} y={-207} s={1.02} shade={2} />
          <Crown x={56} y={-209} s={0.85} />
          <Crown x={-6} y={-150} s={1.27} fruit />
        </g>
      ) : (
        <Palm x={766} y={298} s={1.21} />
      )}
      {stage >= 5 && (
        <>
          <JasmineBush x={291} y={415} s={0.99} stage={stage} />
          <JasmineBush x={823} y={411} s={0.97} stage={stage} />
        </>
      )}
      {stage >= 3 && (
        <g transform="translate(399 248)">
          <g className="gardenButterfly">
            <path
              d="M0 0C-38 -41 -33 15 -7 3C-19 18 0 21 0 3C10 24 18 7 8 4C39 8 19 -36 0 0"
              stroke="#70372b"
              strokeWidth="3"
              fill="#f49838"
            />
          </g>
        </g>
      )}
      <path d="M0 402Q157 409 321 466Q728 505 1000 370V490H0Z" fill="#1a4936" />
      {times(32).map((i) => (
        <g
          key={i}
          transform={`translate(${i * 33} ${488 - Math.pow(Math.abs((i - 15) / 17), 2) * 68}) rotate(${scatter(i) * 111 - 55}) scale(${0.55 + scatter(i + 14) * 0.63})`}
        >
          <path
            d="M0 32Q-47 -3 3 -58Q36 -8 0 32"
            fill={["#236043", "#367049", "#266242", "#598439"][i % 4]}
          />
          <path d="M0 14L3 -39" stroke="#9caf4f" strokeWidth="2" />
        </g>
      ))}
      {stage >= 5 &&
        [34, 136, 176, 367, 771, 923, 971].map((x, i) => (
          <g
            key={i}
            transform={`translate(${x} ${[410, 438, 416, 474, 459, 403, 423][i]})`}
          >
            {times(8).map((n) => (
              <ellipse
                key={n}
                cy="-11"
                rx="6"
                ry="11"
                transform={`rotate(${n * 45})`}
                fill={i % 2 ? "#f38632" : "#fbb341"}
              />
            ))}
            <circle r="6" fill="#ad471f" />
          </g>
        ))}
    </svg>
  );
}
export const GardenArt = memo(Landscape);
