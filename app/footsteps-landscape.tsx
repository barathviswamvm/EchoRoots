import { ChildhoodDetail } from "./childhood-details";
import { memo } from "react";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function Palm({
  x,
  y,
  size,
  flip = false,
}: {
  x: number;
  y: number;
  size: number;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size * (flip ? -1 : 1)} ${size})`}
    >
      <path d="M-7 0Q-33-75 0-154 Q-21-73 6 0Z" fill="#5c4730" />
      <path d="M-7 0Q-33-75 0-154 Q-26-77-3 0Z" fill="#a36a3a" />
      <g transform="translate(0 -147)">
        <g className="fjSway">
          {[
            [-9, 1],
            [30, 1],
            [-58, 1],
            [52, -1],
            [-27, -1],
            [14, -1],
          ].map(([r, f], i) => (
            <g key={i} transform={`scale(${f} 1) rotate(${r})`}>
              <path
                d="M0 0 Q37-42 77 4Q39-24 0 0"
                fill={i % 2 ? "#205c47" : "#357248"}
              />
              {seq(13).map((j) => (
                <path
                  key={j}
                  transform={`translate(${6 + j * 5},${-Math.sin((j + 1) * 0.207) * 15})`}
                  d={`M0 0l${13 - j * 0.6} ${7 + Math.sin(j * 0.26) * 16}L6 0`}
                  fill={i % 2 ? "#205c47" : "#357248"}
                />
              ))}
              <path
                d="M0 0Q39-36 75 4"
                fill="none"
                stroke="#9eae57"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}
function Flower({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="fjBloom">
        {seq(6).map((i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-5.2"
            rx="3"
            ry="5.8"
            transform={`rotate(${i * 60})`}
            fill={i % 2 ? "#fffdec" : "#ffefc4"}
          />
        ))}
        <circle r="2.8" fill="#ffae39" />
      </g>
    </g>
  );
}
function House({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path fill="#f4ca83" d="M0 0v-37l27-19 29 19V0Z" />
      <path fill="#e69c63" d="M56 0v-37h56V0Z" />
      <path fill="#973f2b" d="M-7-33L27-64l32 31h-8L27-54 1-33Z" />
      <path fill="#cb5b32" d="M26-64h64l31 31H57Z" />
      {seq(12).map((i) => (
        <path
          key={i}
          stroke="#e78849"
          strokeWidth="1.7"
          d={`M${30 + i * 5} -62l27 27`}
        />
      ))}
      <path
        fill="#2f5646"
        d="M18 0v-27h16V0Zm54-11v-16h14v16Zm21 0v-16h14v16Z"
      />
      <path fill="#ffde8b" d="M75 -14v-10h3v10Zm5 0v-10h3v10Z" />
    </g>
  );
}
function Temple() {
  return (
    <g transform="translate(176 237)">
      <path d="M-69 1V-42h138V1" fill="#f9ca7a" />
      {seq(13).map((i) => (
        <rect
          key={i}
          x={-66 + i * 10.4}
          width="6"
          y="-42"
          height="42"
          fill="#bb5337"
        />
      ))}
      <path d="M-50 0v-45h100V0" fill="#b65735" />
      <path d="M-33 0v-45h66V0" fill="#f3af62" />
      <path d="M-18 0v-28q18-25 36 0V0" fill="#433730" />
      {seq(7).map((i) => (
        <g
          key={i}
          transform={`translate(0 ${-43 - i * 15}) scale(${1 - i * 0.103} 1)`}
        >
          <path d="M-53-2H53L46-16h-92Z" fill={i % 2 ? "#ef9752" : "#e08345"} />
          {seq(7).map((j) => (
            <path
              key={j}
              d={`M${-42 + j * 13} -3 v-5 q3-7 6 0v5`}
              fill={i % 2 ? "#b05336" : "#b16134"}
            />
          ))}
          <path d="M-53 0l-6-6H59l-6 6Z" fill="#a34f2e" />
          <path d="M-58-6H58" stroke="#ffce7c" strokeWidth="2" />
        </g>
      ))}
      <path d="M-22-147q4-17 22-17t22 17Z" fill="#cb6035" />
      {seq(5).map((i) => (
        <path key={i} d={`M${i * 8 - 16} -160l-3-6 3-6 3 6Z`} fill="#986034" />
      ))}
    </g>
  );
}
function Banyan() {
  return (
    <g>
      <path
        d="M503 271q62-74-30-138l52 33 6-55 19 62 50-39q-87 82-16 137Z"
        fill="#64472f"
      />
      <path
        d="M537 257q-25-89 38-101M531 242q17-61-41-92"
        fill="none"
        stroke="#97562d"
        strokeWidth="8"
      />
      {seq(16).map((i) => (
        <path
          key={i}
          d={`M${428 + i * 15} 124q-4 49 2 ${50 + 66 * Math.abs(Math.sin(i * 6.85))}`}
          fill="none"
          stroke="#554f2e"
          strokeWidth={(i % 3) + 1}
        />
      ))}
      {seq(30).map((i) => (
        <ellipse
          key={i}
          cx={540 + Math.sin(i * 5) * 124}
          cy={102 + Math.cos(i * 3) * 39}
          rx={40 + (i % 4) * 9}
          ry={34 + (i % 3) * 11}
          fill={["#235c40", "#346542", "#608042", "#1e5845", "#447440"][i % 5]}
        />
      ))}
    </g>
  );
}
function Sari({ small = false }: { small?: boolean }) {
  return (
    <g
      transform={
        small ? "translate(350 341) scale(-.71 .73)" : "translate(306 341)"
      }
    >
      <ellipse cy="3" rx="22" ry="5" fill="#8d603b" opacity=".36" />
      <g className="fjStride">
        <path
          d="M-7-25L-8-1"
          stroke="#71382a"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g className="fjStride fjOther">
        <path
          d="M6-25L8-1"
          stroke="#71382a"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <path
        d={small ? "M10-54l19-17" : "M10-61l14 19 4-6"}
        stroke="#9c4b2e"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-10-59l-7 24"
        stroke="#9c4b2e"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M-6-80h12v12h-12Z" fill="#a95229" />
      <path
        d="M-16-54q-4-16 12-18h10q13 4 12 14l-8 3 3 14h-27l6-13Z"
        fill={small ? "#ffbd43" : "#12574a"}
      />
      <path
        d="M-11-45Q-11-32-19-9Q1 0 20-8L11-47Z"
        fill={small ? "#1d8075" : "#de5128"}
      />
      <path
        d="M-16-15Q1-7 18-14"
        fill="none"
        stroke="#ffbd46"
        strokeWidth="4"
      />
      {!small && (
        <g>
          <path d="M-12-43q23-9 20-27l6 4-4 28-9 30-17-3Z" fill="#c13d22" />
          <path
            d="M-11-73L14-51Q-16-41-16-8l-13-5q23-40 12-56Z"
            fill="#ee682a"
          />
          <path
            d="M-14-71L9-51Q-14-43-20-11"
            stroke="#ffc562"
            strokeWidth="3"
            fill="none"
          />
        </g>
      )}
      <circle cy="-81" r="11" fill="#2d3027" />
      <circle cx="-4" cy="-73" r="9" fill="#272921" />
      {small ? (
        <path
          d="M-6-75q4 19-4 26"
          stroke="#29271d"
          strokeWidth="7"
          fill="none"
        />
      ) : (
        seq(7).map((i) => (
          <Flower
            key={i}
            x={-4 + Math.sin(i * 1.4) * 4}
            y={-76 + i * 3.6}
            s={0.33}
          />
        ))
      )}
    </g>
  );
}
function Tea() {
  return (
    <g transform="translate(113 329)">
      <ellipse rx="58" ry="10" fill="#e6a953" />
      <path
        d="M20-38q37-8 13 18l-15 5"
        fill="none"
        stroke="#fff5cf"
        strokeWidth="8"
      />
      <path d="M-34-45q0 45 34 45t34-45Z" fill="#fff4d4" />
      <ellipse cy="-45" rx="34" ry="9" fill="#fff8df" />
      <ellipse cy="-43" rx="30" ry="6" fill="#b65b26" />
      <path d="M-25-23h50" stroke="#19917a" strokeWidth="5" />
      <path
        d="M-6-60q-11-12 0-20t1-17M6-63q-7-10 2-17"
        className="fjSteam"
        stroke="white"
        strokeLinecap="round"
        strokeWidth="4"
        fill="none"
      />
    </g>
  );
}
export const Landscape = memo(function Landscape({
  motif,
  moving,
  detail,
}: {
  detail?: string;
  motif: string;
  moving: boolean;
}) {
  const rain = motif === "rain",
    river = motif === "river" || motif === "jasmine" || motif === "home",
    flowers = motif === "jasmine" || motif === "garland" || motif === "home";
  return (
    <svg
      className={"fjScene" + (moving ? " fjMoving" : "")}
      viewBox="0 0 660 386"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fjSky" x1="0" x2="0" y1="0" y2="1">
          <stop
            stopColor={
              rain ? "#738b99" : motif === "home" ? "#cf7b73" : "#ffae72"
            }
          />
          <stop offset=".52" stopColor={rain ? "#d2cba9" : "#ffe7a8"} />
        </linearGradient>
        <linearGradient id="fjPath" x1="0" x2=".56" y1="0" y2="1">
          <stop stopColor="#ffdc90" />
          <stop offset="1" stopColor="#ef9954" />
        </linearGradient>
        <linearGradient id="fjPonds" x1="0" x2=".5" y1="0" y2="1">
          <stop stopColor="#fae299" />
          <stop offset=".5" stopColor="#8abeb1" />
          <stop offset="1" stopColor="#418985" />
        </linearGradient>
        <filter id="fjInk">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".54"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect width="660" height="386" fill="url(#fjSky)" />
      <g opacity={rain ? 0.35 : 1}>
        <circle cx="395" cy="109" r="85" fill="#fff7b3" opacity=".18" />
        <circle cx="395" cy="109" r="63" fill="#fff7b3" opacity=".25" />
        <circle cx="395" cy="109" r="46" fill="#fffad4" />
      </g>
      <path
        d="M7 55q7-18 34-13 14-33 57 0 23-6 37 13Zm426 39q21-25 54-20 35-33 65 4 32-2 54 17Zm-247 16q9-12 31-11 24-22 47 0 33 3 47 11Z"
        fill="#fff4ca"
        opacity=".65"
      />
      <g
        className="fjBirds"
        fill="none"
        stroke="#7d4938"
        strokeWidth="2.7"
        strokeLinecap="round"
      >
        {seq(5).map((i) => (
          <path
            key={i}
            transform={`translate(${225 + i * 24},${55 + Math.cos(i * 1.3) * 17}) scale(${i * 0.09 + 0.58})`}
            d="M-12-5Q-4-6 0 2Q3-5 12-5"
          />
        ))}
      </g>
      <g transform={motif === "hills" ? "translate(0 -42)" : ""}>
        <path
          d="M0 185l63-52 44 15 54-38 72 45 53-11 65 26 61-29 72-34 43 26 30-16 88 59 35-11v115H0Z"
          fill="#c4916a"
        />
        <path
          d="M0 121Q69 121 129 177L258 143Q305 143 370 178Q445 179 602 127L670 146V270H0Z"
          fill="#8d9b69"
        />
        <path
          d="M0 182Q104 131 228 164T389 189Q577 124 660 166V282H0Z"
          fill="#497c5e"
        />
        {seq(17).map((i) => (
          <path
            key={i}
            d={`M${-50 + i * 50} ${163 + (i % 3) * 5}q22 12 46 1`}
            fill="none"
            stroke="#f7ce71"
            opacity=".23"
            strokeWidth="3"
          />
        ))}
      </g>
      <path d="M0 175Q170 229 422 192T660 184V386H0Z" fill="#cfb645" />
      {seq(23).map((i) => (
        <circle
          key={i}
          cx={i * 30}
          cy={204 + Math.cos(i * 1.2) * 8}
          r={8 + (i % 5) * 3}
          fill={["#648141", "#377459", "#7a9244"][i % 3]}
        />
      ))}
      <path d="M0 204Q109 224 274 216T660 202V386H0Z" fill="#87a044" />
      <path
        d="M0 225Q112 257 265 226T660 222M0 260Q200 265 375 245T660 234"
        fill="none"
        stroke="#ecbd50"
        strokeWidth="10"
      />
      {river && (
        <g>
          <path
            d="M361 203Q575 207 565 220T375 241Q249 262 660 321V220Q507 193 361 203Z"
            fill="url(#fjPonds)"
          />
          <g className="fjRipple">
            {seq(16).map((i) => (
              <path
                key={i}
                d={`M${441 + Math.sin(i) * 65 + i * 9} ${219 + i * 4}h${12 + 17 * Math.cos(i * 4)}`}
                stroke="#fff6c1"
                strokeWidth={(i % 2) + 1}
              />
            ))}
          </g>
          <path d="M485 255q23 14 52-1l-7 9h-40Z" fill="#864229" />
          <path d="M510 256v-23l16 20Z" fill="#fff0bd" />
        </g>
      )}
      {!river && motif !== "banyan" && <House x={451} y={233} s={0.8} />}
      {motif === "temple" ? (
        <Temple />
      ) : (
        <>
          <House x={122} y={237} s={0.88} />
          <House x={204} y={233} s={0.52} />
        </>
      )}
      <Palm x={99} y={248} size={0.85} />
      <Palm x={68} y={250} size={1.23} flip />
      {motif === "banyan" || motif === "tea" ? (
        <Banyan />
      ) : (
        <>
          <Palm x={578} y={228} size={0.91} />
          <Palm x={631} y={241} size={1.19} flip />
        </>
      )}
      <path
        d="M0 257Q150 270 324 237L281 386H0ZM660 315Q532 278 351 273L399 386H660Z"
        fill="#7f963a"
      />
      <path
        d="M322 213C397 219 249 238 329 252Q558 287 354 329Q302 366 497 398L162 400Q101 368 303 313Q505 282 284 257C220 245 391 224 322 213Z"
        fill="url(#fjPath)"
      />
      {seq(22).map((i) => (
        <ellipse
          key={i}
          cx={309 + Math.cos(i * 8) * 98}
          cy={310 + i * 4}
          rx={2 + (i % 9)}
          ry={1 + (i % 2)}
          fill="#bd6b34"
          opacity=".46"
        />
      ))}
      {[false, true].map((right) => (
        <g
          key={String(right)}
          transform={right ? "translate(660 25) scale(-1 1)" : ""}
        >
          {seq(24).map((i) => (
            <ellipse
              key={i}
              cx={i * 10 - 36}
              cy={285 + i * 3.1}
              rx={18 + (i % 5) * 7}
              ry={12 + (i % 6) * 6}
              fill={["#3c7043", "#4b7f3d", "#78a13c", "#627f38"][i % 4]}
            />
          ))}
          <path d="M0 295Q176 299 239 411H0" fill="#225c42" />
          {seq(35).map((i) => (
            <g
              key={i}
              transform={`translate(${5 + i * 6} ${300 + Math.sin(i * 32) * 22 + i * 2.6}) rotate(${i * 47})`}
            >
              <path
                d="M0 0Q-20-20 0-46Q16-23 0 0"
                fill={["#518a46", "#195039", "#9ca742", "#2c7857"][i % 4]}
              />
              <path
                d="M0 0V-37"
                stroke="#d3bd4f"
                opacity=".55"
                strokeWidth="2"
              />
            </g>
          ))}
          {seq(flowers ? 18 : 6).map((i) =>
            flowers ? (
              <Flower
                key={i}
                x={i * 12 + 9}
                y={277 + Math.cos(i * 7.6) * 21 + i * 5}
                s={0.6 + (i % 4) * 0.27}
              />
            ) : (
              <circle
                key={i}
                cx={i * 29 + 6}
                cy={267 + Math.sin(i) * 24 + i * 14}
                r={3 + (i % 4) * 2}
                fill={i % 2 ? "#f97938" : "#ffc748"}
              />
            ),
          )}
        </g>
      ))}
      {!detail && motif === "tea" && <Tea />}
      {detail && <ChildhoodDetail scene={detail} />}
      {motif === "garland" && (
        <g>
          {seq(33).map((i) => (
            <Flower
              key={i}
              x={i * 21}
              y={Math.abs(65 * Math.sin((i * Math.PI) / 16))}
              s={1.45}
            />
          ))}
        </g>
      )}
      <Sari />
      <Sari small />
      {rain && (
        <g className="fjRain">
          {seq(125).map((i) => (
            <path
              key={i}
              d={`M${(i * 227) % 685} ${((i * 83) % 457) - 49}l-6 21`}
              stroke="#fffff0"
              strokeWidth="1.8"
              opacity=".55"
            />
          ))}
        </g>
      )}
      <rect
        width="660"
        height="386"
        opacity=".14"
        filter="url(#fjInk)"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
});
