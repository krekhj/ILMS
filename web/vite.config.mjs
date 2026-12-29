import {defineConfig} from "vite"
export default defineConfig({
  build:{rollupOptions:{onwarn(warning,warn){
    // Dependencies also target React Server Components. This build is client-only.
    if(warning.code==="MODULE_LEVEL_DIRECTIVE" && warning.message.includes("use client"))return
    warn(warning)
  }}}
})
