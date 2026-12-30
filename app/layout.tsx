import './globals.css'
import {config} from './config'
export const metadata={metadataBase:new URL(config.DOMAIN),icons:{icon:'/icon.webp'},verification:{google:config.SEARCH_CONSOLE||undefined}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en-US" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:`try{document.documentElement.dataset.theme=localStorage.getItem('miroba-theme')||'light'}catch{}`}}/></head><body>{children}</body></html>}
