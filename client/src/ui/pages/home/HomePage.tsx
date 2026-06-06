import React from "react";
import { Hero } from "./sections/Hero";
import { Browse } from "./sections/Browse";
import { AgentMatch } from "./sections/AgentMatch";
import { Help } from "./sections/Help";

export function HomePage() {
  return (
    <main>
      <Hero />
      <Browse />
      <AgentMatch />
      <Help />
    </main>
  );
}

