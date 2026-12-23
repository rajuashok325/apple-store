module.exports = {
  apps: [
    { name: "techstore-auth", cwd: "./backend/services/authentication", script: "src/server.js", instances: 1, exec_mode: "fork", env: { NODE_ENV: "production", PORT: 3001 }, max_memory_restart: "300M", restart_delay: 1000 },
    { name: "techstore-user", cwd: "./backend/services/user", script: "src/server.js", instances: 1, exec_mode: "fork", env: { NODE_ENV: "production", PORT: 3002 }, max_memory_restart: "300M", restart_delay: 1000 },
    { name: "techstore-product", cwd: "./backend/services/product", script: "src/server.js", instances: 1, exec_mode: "fork", env: { NODE_ENV: "production", PORT: 3003 }, max_memory_restart: "300M", restart_delay: 1000 },
    { name: "techstore-order", cwd: "./backend/services/order", script: "src/server.js", instances: 1, exec_mode: "fork", env: { NODE_ENV: "production", PORT: 3004 }, max_memory_restart: "300M", restart_delay: 1000 }
  ]
};
