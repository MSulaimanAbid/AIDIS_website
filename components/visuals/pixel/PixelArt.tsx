/**
 * @file Re-exports the hero pixel illustrations, one per page.
 *
 * What it does: gathers HomeArt, AboutArt, ServicesArt, WorkArt and ContactArt under one import
 * path (each file holds its desktop and phone compositions).
 *
 * Why it exists: pages import every hero illustration from one place instead of five files.
 * Shared drawing pieces (canvas, small windows, bars, wires, folders) are in ./primitives.tsx.
 */
export { HomeArt } from "./HomeArt";
export { AboutArt } from "./AboutArt";
export { ServicesArt } from "./ServicesArt";
export { WorkArt } from "./WorkArt";
export { ContactArt } from "./ContactArt";
