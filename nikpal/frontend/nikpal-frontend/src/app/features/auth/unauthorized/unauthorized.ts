import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({ selector: 'app-unauthorized', standalone: true, imports: [RouterLink], template: `<main><section><h1>دسترسی غیرمجاز</h1><p>شما مجوز لازم برای مشاهده این بخش را ندارید.</p><a routerLink="/admin/dashboard">بازگشت به داشبورد</a></section></main>`, styles: [`:host{direction:rtl}main{min-height:100dvh;display:grid;place-items:center;background:#f3f6f8}section{width:min(100%,430px);padding:32px;border-radius:26px;background:white;text-align:right;box-shadow:0 20px 50px #0001}a{color:#007a51;font-weight:700}`] })
export class Unauthorized {}
