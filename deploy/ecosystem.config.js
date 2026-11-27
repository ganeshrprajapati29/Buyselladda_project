// PM2 config: a single, separately-named process so existing PM2 apps are not affected
module.exports = {
  apps: [
    {
      name: 'buyselladda-api',
      cwd: __dirname + '/../backend',
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '600M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
