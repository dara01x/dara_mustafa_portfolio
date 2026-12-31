import shapeUrl from "@/assets/helmet/robot.bin?url";

/** What the visitor sees first goes first: this ends when the robot of the hero stands there, or never will. */
export const hero = { ready: Promise.resolve() as Promise<unknown> };

/** The hero and the about page both need the shape of the robot, at about the same time: it is downloaded once. */
let download: Promise<ArrayBuffer> | undefined;
export const loadFile = () =>
  (download ??= fetch(shapeUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
    .catch((error) => {
      download = undefined; // the next one may try again
      throw error;
    }));
