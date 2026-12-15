// Runs the inverse lithography optimization off the main thread and sends each iteration back.
import { createOptimizer, iterations } from './ilt-model.js';

const optimizer = createOptimizer();
for (let i = 0; i <= iterations; i++) {
  const result = optimizer.step();
  postMessage(result, [result.mask.buffer, result.print.buffer]);
}
