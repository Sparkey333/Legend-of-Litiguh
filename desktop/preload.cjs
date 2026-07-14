const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("litiguhDesktop", {
  platform: process.platform,
  isDesktop: true,
});
