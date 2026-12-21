"use client";

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Physics2DPlugin } from "gsap/Physics2DPlugin";
import { Observer } from "gsap/Observer";

gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  SplitText,
  CustomEase,
  Draggable,
  InertiaPlugin,
  Physics2DPlugin,
  Observer,
);

export {
  gsap,
  useGSAP,
  ScrollTrigger,
  SplitText,
  CustomEase,
  Draggable,
  InertiaPlugin,
  Physics2DPlugin,
  Observer,
};
