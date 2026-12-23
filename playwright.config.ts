import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',workers:1,timeout:80000,expect:{timeout:12000},
 use:{
  baseURL:'http://127.0.0.1:4193',viewport:{width:1440,height:900},locale:'ko-KR',
  screenshot:'only-on-failure',trace:'retain-on-failure',acceptDownloads:true,
  launchOptions:{channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']},
 },
 webServer:{command:'npm run preview -- --port 4193',url:'http://127.0.0.1:4193',timeout:30000,reuseExistingServer:false},
 reporter:'list'
})
