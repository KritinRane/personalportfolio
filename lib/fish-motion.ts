export type Swimmer = {
  x: number; y: number; vx: number; vy: number; angle: number;
  size: number; phase: number; seed: number; fright: number;
};
export type FishPointer = { x: number; y: number; speed: number; last: number; active: boolean };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Long swimming passes with a bounded heading: the pointer never becomes an orbit center. */
export function stepFish(fish: Swimmer, others: Swimmer[], pointer: FishPointer, width: number, height: number, time: number, elapsed: number, dt: number) {
  const direction = fish.vx < 0 ? -1 : 1;
  let slope = Math.sin(elapsed * .19 + fish.seed * 1.8) * .12;
  let behavior = "drifting";
  fish.fright = Math.max(0, fish.fright - .009 * dt);

  // Gently change depth while maintaining forward progress.
  const band = Math.min(105, height * .23);
  if (fish.y < band) slope += clamp((band - fish.y) / band, 0, 1) * .52;
  if (fish.y > height - band) slope -= clamp((fish.y - height + band) / band, 0, 1) * .52;

  if (pointer.active) {
    const dx = pointer.x - fish.x;
    const dy = pointer.y - fish.y;
    const distance = Math.hypot(dx, dy);
    const ahead = dx * direction;
    const pointerSpeed = pointer.speed * Math.exp(-(time - pointer.last) / 180);
    if (distance < 230 && ahead > -30) {
      if (pointerSpeed > .75) fish.fright = Math.max(fish.fright, .65);
      if (distance < 85 || fish.fright > .1) {
        // A passing obstacle gets a shallow sidestep, never a full rotation.
        slope += (dy > 0 ? -1 : 1) * .38 * (1 - distance / 300);
        behavior = fish.fright > .1 ? "startled" : "passing by";
      } else {
        // A brief glance toward a slow cursor, while continuing on the same course.
        slope += clamp(dy / Math.max(Math.abs(dx), 80), -.12, .12);
        behavior = "curious";
      }
    }
  }
  for (const other of others) {
    if (other === fish) continue;
    const dx = (other.x - fish.x) * direction;
    const dy = other.y - fish.y;
    if (dx > 0 && dx < 120 && Math.abs(dy) < 70) slope += (dy > 0 ? -1 : 1) * .13;
  }
  if (fish.fright > .1) behavior = "startled";

  // Heading and velocity are coupled, so the fish never slides sideways while turning.
  const target = Math.atan2(clamp(slope, -.57, .57), direction);
  const delta = Math.atan2(Math.sin(target - fish.angle), Math.cos(target - fish.angle));
  fish.angle += clamp(delta, -.009 * dt, .009 * dt);
  const cruise = .37 + (1 - fish.size) * .16;
  const desiredSpeed = cruise + fish.fright * .9;
  const currentSpeed = Math.hypot(fish.vx, fish.vy);
  const speed = currentSpeed + (desiredSpeed - currentSpeed) * Math.min(1, .035 * dt);
  fish.vx = Math.cos(fish.angle) * speed;
  fish.vy = Math.sin(fish.angle) * speed;
  fish.x += fish.vx * dt;
  fish.y = clamp(fish.y + fish.vy * dt, 30, Math.max(30, height - 30));
  const margin = Math.min(width * .18, height * .28, 185) * fish.size * 1.8;
  if (direction > 0 && fish.x > width + margin) fish.x = -margin;
  if (direction < 0 && fish.x < -margin) fish.x = width + margin;
  fish.phase += dt * (.028 + speed * .045);
  return behavior;
}
