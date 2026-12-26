"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import s from "./cowork.module.css";

export default function Payload({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: string;
}) {
  const block = useRef<HTMLPreElement>(null);
  const [result, feedback] = useState<"idle" | "copied" | "manual">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      feedback("copied");
    } catch {
      block.current?.focus();
      feedback("manual");
    }
  }

  return (
    <details
      className={s.payload}
      onToggle={(e) => {
        if (!e.currentTarget.open) feedback("idle");
      }}
    >
      <summary>{title}</summary>
      <pre translate="no" ref={block} tabIndex={0}>
        {text}
      </pre>
      <div className={s.copy}>
        <button type="button" onClick={copy}>
          {result === "copied" ? (
            <Check size={16} aria-hidden />
          ) : (
            <Copy size={16} aria-hidden />
          )}
          {action}
        </button>
        <span role="status">
          {result === "copied"
            ? "Copied."
            : result === "manual"
              ? "Select and copy the text above."
              : ""}
        </span>
      </div>
    </details>
  );
}
