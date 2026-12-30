import{ar as l}from"./main-7QyXXfbT.js";function u(o,t){return{formattedLog:l(()=>{var e;return(e=o.versionData)!=null&&e.log?o.versionData.log.replace(/\\r\\n/g,`
`).replace(/\\n/g,`
`).split(`
`).filter(n=>n.trim()!==""):[]}),goToGitHub:()=>{window.open("https://github.com/allinssl/allinssl","_blank"),t("update:show",!1)},handleClose:()=>{t("update:show",!1)}}}export{u as useUpdateLogModalController};
