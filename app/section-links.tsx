"use client";

import {
  ArrowLeftRight,
  BookOpen,
  ChartNoAxesCombined,
  CloudUpload,
  FileAudio,
  HeartHandshake,
  Languages,
  MessagesSquare,
  Sparkles,
  Target,
  UsersRound,
} from "lucide-react";
import { sections, sectionOf } from "../lib/sections.mjs";
import { useLanguage } from "./ui";
import s from "./section-links.module.css";

const areas = {
  together: "Together",
  journal: "Memories",
  insights: "Insights",
};
const icons = {
  together: HeartHandshake,
  generations: UsersRound,
  relay: FileAudio,
  journal: BookOpen,
  ask: MessagesSquare,
  conversation: Languages,
  studio: Sparkles,
  insights: ChartNoAxesCombined,
  goals: Target,
  impact: ArrowLeftRight,
  pocket: CloudUpload,
};

export default function SectionLinks({ screen }: { screen: string }) {
  const { copy: ui } = useLanguage();
  const area = sectionOf(screen) as keyof typeof sections;
  if (!Object.hasOwn(sections, area) || !sections[area].includes(screen))
    return null;
  const titles = {
    together: ui("Pair"),
    generations: ui("Group"),
    relay: ui("Files"),
    journal: ui("Stories"),
    ask: ui("Ask"),
    conversation: ui("Translate"),
    studio: ui("Studio"),
    insights: ui("Week"),
    goals: ui("Goals"),
    impact: ui("Compare"),
    pocket: ui("Import"),
  };
  return (
    <div
      role="navigation"
      aria-label={ui(areas[area])}
      className={s.links}
      data-section={area}
    >
      {sections[area].map((key) => {
        const id = key as keyof typeof icons;
        const Icon = icons[id];
        return (
          <a
            key={id}
            href={"#" + id}
            aria-current={id === screen ? "page" : undefined}
          >
            <Icon aria-hidden size={19} strokeWidth={1.9} />
            <span>{titles[id]}</span>
          </a>
        );
      })}
    </div>
  );
}
