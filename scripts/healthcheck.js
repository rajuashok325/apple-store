const services = [
  ["authentication", 3001],
  ["user", 3002],
  ["product", 3003],
  ["order", 3004]
];

Promise.all(services.map(async ([name, port]) => {
  try {
    const response = await fetch(`http://localhost:${port}/health`);
    const body = await response.text();
    console.log(`${name}: ${response.status} ${body}`);
  } catch (error) {
    console.error(`${name}: unavailable (${error.message})`);
    process.exitCode = 1;
  }
}));
