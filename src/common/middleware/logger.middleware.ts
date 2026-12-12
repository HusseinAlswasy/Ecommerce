
import type {Request,Response,NextFunction} from 'express';

export function logger(req:Request,res:Response,next:NextFunction){
    console.log(`Request Method: ${req.method} | Request URL: ${req.url} | Request Time: ${new Date().toISOString()}`);
    next();
}