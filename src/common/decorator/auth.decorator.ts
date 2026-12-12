import { SetMetadata } from "@nestjs/common"

export const token_Key = (key:string , value:any)=>{
    return SetMetadata(key, value)
}