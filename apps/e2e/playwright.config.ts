import {defineConfig} from '@playwright/test';
export default defineConfig({
  workers:2,
  use:{baseURL:process.env.TEST_ORIGIN??'http://127.0.0.1:3000',
    launchOptions:process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}},
  projects:[320,360,768,1024,1440,1920].map(width=>({name:'width-'+width,use:{viewport:{width,height:900}}}))
});
