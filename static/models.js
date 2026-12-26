// The AI, running in the browser: TF-IDF + Logistic Regression, and an Isolation Forest.
(function (LL) {
  // Pieces of words, 2 to 5 letters, so "NETFLIXCOM" still looks like "netflix".
  function grams(text) {
    const counts = new Map();
    for (const word of text.toLowerCase().split(/\s+/).filter(Boolean)) {
      const padded = ` ${word} `;
      for (let n = 2; n <= 5; n++) {
        for (let i = 0; i === 0 || i + n <= padded.length; i++) {
          const g = padded.slice(i, i + n);
          counts.set(g, (counts.get(g) || 0) + 1);
        }
        if (padded.length <= n) break;
      }
    }
    return counts;
  }

  // Learns from [text, label] examples. Returns a function: text -> {label, probability}.
  function train(examples, C = 20, steps = 400) {
    const classes = [...new Set(examples.map((e) => e[1]))].sort();
    const docs = examples.map((e) => grams(e[0]));
    const vocab = new Map(), df = [];
    for (const doc of docs) for (const g of doc.keys()) {
      if (!vocab.has(g)) { vocab.set(g, df.length); df.push(0); }
      df[vocab.get(g)]++;
    }
    const idf = df.map((n) => Math.log((1 + docs.length) / (1 + n)) + 1);
    const vector = (counts) => {
      const v = [];
      let norm = 0;
      for (const [g, n] of counts) {
        const i = vocab.get(g);
        if (i === undefined) continue;
        v.push([i, n * idf[i]]);
        norm += (n * idf[i]) ** 2;
      }
      return v.map(([i, x]) => [i, x / Math.sqrt(norm)]);
    };
    const X = docs.map(vector), y = examples.map((e) => classes.indexOf(e[1]));
    const K = classes.length, V = df.length, size = K * (V + 1); // last row of W is the intercept

    function probabilities(W, x) {
      const scores = classes.map((_, k) => W[V * K + k]);
      for (const [i, value] of x) for (let k = 0; k < K; k++) scores[k] += W[i * K + k] * value;
      const max = Math.max(...scores), exp = scores.map((s) => Math.exp(s - max));
      const sum = exp.reduce((a, b) => a + b, 0);
      return exp.map((e) => e / sum);
    }

    // Gradient descent with momentum (Nesterov).
    let W = new Float64Array(size), look = new Float64Array(size);
    const rate = 1 / (0.5 * X.length + 1 / C);
    for (let step = 1, t = 1; step <= steps; step++) {
      const gradient = new Float64Array(size);
      for (let k = 0; k < V * K; k++) gradient[k] = look[k] / C;
      X.forEach((x, row) => {
        const p = probabilities(look, x);
        for (let k = 0; k < K; k++) {
          const error = p[k] - (y[row] === k ? 1 : 0);
          gradient[V * K + k] += error;
          for (const [i, value] of x) gradient[i * K + k] += error * value;
        }
      });
      const next = new Float64Array(size), tNext = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      for (let j = 0; j < size; j++) next[j] = look[j] - rate * gradient[j];
      for (let j = 0; j < size; j++) look[j] = next[j] + ((t - 1) / tNext) * (next[j] - W[j]);
      W = next; t = tNext;
    }

    return (text) => {
      const p = probabilities(W, vector(grams(text)));
      const best = p.indexOf(Math.max(...p));
      return { label: classes[best], probability: p[best] };
    };
  }

  // Isolation Forest: odd points are separated from the rest by very few random cuts.
  function isolationScores(points, trees = 100, seed = 1) {
    const random = () => { // small seeded generator, so the same file gives the same answer
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const average = (n) => (n <= 1 ? 0 : n === 2 ? 1 : 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n);
    const size = Math.min(256, points.length), depth = Math.ceil(Math.log2(size));
    function build(rows, level) {
      if (level >= depth || rows.length <= 1) return { n: rows.length };
      const feature = Math.floor(random() * rows[0].length);
      const values = rows.map((r) => r[feature]), low = Math.min(...values), high = Math.max(...values);
      if (low === high) return { n: rows.length };
      const cut = low + random() * (high - low);
      return { feature, cut, left: build(rows.filter((r) => r[feature] <= cut), level + 1), right: build(rows.filter((r) => r[feature] > cut), level + 1) };
    }
    const length = (node, p, level) => (node.cut === undefined ? level + average(node.n)
      : length(p[node.feature] <= node.cut ? node.left : node.right, p, level + 1));
    const forest = Array.from({ length: trees }, () => {
      const pool = [...points];
      for (let i = 0; i < size; i++) {
        const j = i + Math.floor(random() * (pool.length - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return build(pool.slice(0, size), 0);
    });
    return points.map((p) => 2 ** (-forest.reduce((s, tree) => s + length(tree, p, 0), 0) / trees / average(size)));
  }

  let categoryModel, intentModel;
  const INTENTS = {
    spent: ["how much did i spend", "total spent on food", "what did i pay to swiggy", "spending on shopping in november",
      "how much money went to uber", "food expense last month", "amount paid for rent", "kitna kharcha hua"],
    biggest: ["what was my biggest payment", "largest expense", "most expensive purchase", "highest transaction in october", "sabse bada kharcha"],
    top: ["where does most of my money go", "top categories", "what do i spend the most on", "which category is highest"],
    count: ["how many times did i order from zomato", "number of payments to amazon", "how often did i use uber", "kitni baar"],
    charges: ["how much did the bank charge me", "show bank fees", "any penalty charges", "total charges"],
  };
  const category = () => (categoryModel = categoryModel || train(Object.entries(LL.WORDS)
    .flatMap(([label, words]) => words.split(",").flatMap((w) => [[w, label], [`upi ${w} payment`, label]]))));
  const intent = () => (intentModel = intentModel || train(Object.entries(INTENTS).flatMap(([label, list]) => list.map((t) => [t, label]))));

  Object.assign(LL, {
    isolationScores,
    categoryOf: (text) => { const r = category()(text); return r.probability >= 0.3 ? r.label : "Other"; },
    intentOf: (question) => intent()(question),
  });
})((globalThis.LL = globalThis.LL || {}));
