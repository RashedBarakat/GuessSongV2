const paths={
 artists:"M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3 3 0 0 1 0 6m1 4q5 0 5 6",
 bell:"M4 17h16c-2-3-2-5-2-8a6 6 0 0 0-12 0c0 3 0 5-2 8m6 3q2 2 4 0",
 mute:"M3 3l18 18M6 7c0 5 0 7-2 10h13M10 20q2 2 4 0M10 3q8-1 8 7v2",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3v.2",
 history:"M3 5v5h5M3 10a9 9 0 1 1 2 8M12 7v5l3 2",
 music:"M9 18V5l12-2v13M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0",
 arrow:"M4 12h16m-7-7 7 7-7 7",
 bolt:"M14 2 4 14h7l-1 8 10-12h-7Z",
 cup:"M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-4 1h8",
 disc:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 12q.4-5 6-6",
 sliders:"M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
 restart:"M3 4v6h6M3 10a9 9 0 1 1 2 8",
 volume:"M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q6 7 0 14",
 audio:"M3 9v6m4-9v12m5-16v20m5-16v12m4-9v6",
 calendar:"M4 5h16v16H4zM4 10h16M8 3v4m8-4v4",
 folder:"M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z",
 bulb:"M9 17h6c0-4 4-4 4-9A7 7 0 0 0 5 8c0 5 4 5 4 9M10 21h4",
 skip:"M5 5v14l11-7zM19 5v14"
};
function icon(name){
 return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll("[data-icon]").forEach(el=>el.outerHTML=icon(el.dataset.icon));
document.getElementById("rings").innerHTML=Array.from({length:16},(_,i)=>'<ellipse cx="132" cy="55" rx="'+(49+4*i)+'" ry="'+(16+3*i)+'"/>').join("");
