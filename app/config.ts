export const config={
 BUSINESS_NAME:"Miroba Media",DOMAIN:"https://mirobamedia.com",FOUNDER_NAME:"Khalilur Rahman",
 BUSINESS_EMAIL:"mirobamedia@gmail.com",EMAIL_CONFIRMED:true,
 WHATSAPP_NUMBER:"917002447478",CALENDLY_URL:"https://calendly.com/mirobamedia/30min",
 INSTAGRAM_URL:"",FACEBOOK_URL:"",LINKEDIN_URL:"",
 GOOGLE_ANALYTICS_ID:"",META_PIXEL_ID:"",GTM_ID:"",SEARCH_CONSOLE:""
}
export const services=["Paid Advertising","Lead Generation","Ad Creative","Landing Pages","Lead Follow-Up","Campaign Reporting","Marketing Audit","Other"]
export function waUrl(page:string){
const message=page==="cleaning"?"I own a cleaning business and would like to learn how you can help me attract more recurring customers.":page==="audit"?"I would like to request a free marketing audit for my business.":page==="services"?"I'm interested in your digital marketing services and would like to discuss my business requirements.":"I visited your website and would like to learn more about how you can help my business generate more leads and customers."
return "https://wa.me/"+config.WHATSAPP_NUMBER+"?text="+encodeURIComponent("Hi Miroba Media! "+message)
}
