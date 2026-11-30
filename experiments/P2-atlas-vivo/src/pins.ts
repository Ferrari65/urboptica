/** Marcador de estação em forma de gota, com volume, na cor oficial da linha. */
export function pinImage(color: string): ImageData {
  const w = 56;
  const h = 68;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const drop = new Path2D("M28 62C28 62 6 40 6 26a22 22 0 1 1 44 0C50 40 28 62 28 62z");
  c.shadowColor = "rgba(0,0,0,.45)";
  c.shadowBlur = 6;
  c.shadowOffsetY = 4;
  c.fillStyle = color;
  c.fill(drop);
  c.shadowColor = "transparent";
  const light = c.createRadialGradient(20, 16, 2, 28, 26, 30);
  light.addColorStop(0, "rgba(255,255,255,.45)");
  light.addColorStop(0.55, "rgba(255,255,255,0)");
  light.addColorStop(1, "rgba(0,0,0,.28)");
  c.fillStyle = light;
  c.fill(drop);
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  c.stroke(drop);
  // trem
  c.fillStyle = "#fff";
  c.beginPath();
  c.roundRect(18, 14, 20, 21, 6);
  c.fill();
  c.fillStyle = color;
  c.fillRect(21, 18, 14, 7);
  c.beginPath();
  c.arc(23, 30, 2, 0, 7);
  c.arc(33, 30, 2, 0, 7);
  c.fill();
  c.strokeStyle = "#fff";
  c.beginPath();
  c.moveTo(22, 35);
  c.lineTo(18, 41);
  c.moveTo(34, 35);
  c.lineTo(38, 41);
  c.stroke();
  return c.getImageData(0, 0, w, h);
}
