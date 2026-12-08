import type { Page } from "@playwright/test";
export async function mockUnhomework(page: Page, uid?: string) {
  await page.route("**/src/unhomeworkService.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 import {observePlayerAuth,loadPlayer} from '/src/arcadeService.ts';
 export function observeUnhomeworkAuth(onUser,onError){${uid ? `queueMicrotask(()=>onUser({uid:${JSON.stringify(uid)}}));return()=>{};` : "return observePlayerAuth(onUser,onError);"}}
 export async function unhomeworkStudent(uid){return loadPlayer(uid)}
 export async function getUnhomework(uid,weekId){if(localStorage.getItem('mock-choiceDeny'))throw Error('Un-homework access is not ready.');return JSON.parse(localStorage.getItem('mock-unhomework:'+uid+':'+weekId)||'null')||{completed:[],updatedAt:null}}
 export async function markUnhomework(uid,weekId,id,done){if(localStorage.getItem('mock-choiceSaveFail'))throw Error('Could not save un-homework.');const previous=await getUnhomework(uid,weekId);const completed=done?[...new Set([...previous.completed,id])]:previous.completed.filter(key=>key!==id);const result={completed,updatedAt:'2026-12-08T20:00:00Z'};localStorage.setItem('mock-unhomework:'+uid+':'+weekId,JSON.stringify(result));return result}
 export function choiceError(error){return error.message||'Could not save un-homework.'}
 `,
    }),
  );
}
