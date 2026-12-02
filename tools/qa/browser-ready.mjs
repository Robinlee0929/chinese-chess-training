// A settled normal board includes the introductory piece drop and camera tween.
// busy only covers a normal move; it is not a global animation-complete signal.
export async function waitForSettledBoard(page) {
  await page.waitForFunction(() => window.__chess && !__chess.busy && !__chess.aiThinking);
  return page.evaluate(() => new Promise((resolve, reject) => {
    let previous = null, stableSince = performance.now(), frames = 0, movingFrames = 0;
    const start = stableSince;
    function sample() {
      const x = __chess, now = performance.now(); frames++;
      const values = [...x.camera.position.toArray(), ...x.camera.quaternion.toArray(),
        ...x.controls.target.toArray(), ...x.pieces.flatMap(p => p.position.toArray())];
      if (!previous || values.length !== previous.length || values.some((v, i) => Math.abs(v - previous[i]) > 1e-9)) {
        stableSince = now; movingFrames++;
      }
      previous = values;
      const landed = x.pieces.every(p => Math.abs(p.position.y - .18) < 1e-8
        && Math.abs(p.position.x - (p.userData.c - 4)) < 1e-8
        && Math.abs(p.position.z - (4.5 - p.userData.r)) < 1e-8);
      if (!x.busy && !x.aiThinking && landed && now - stableSince >= 150)
        return resolve({ durationMs: now - start, frames, movingFrames, pieceCount: x.pieces.length, landed });
      if (now - start > 15000) return reject(Error('Rendered board and camera did not settle'));
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
}
