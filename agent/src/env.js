// Load an optional .env file without third-party packages.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const filename=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','.env');
try {
  for(const line of readFileSync(filename,'utf8').split(/\r?\n/)){
    const match=line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if(match && !(match[1] in process.env)){
      let value=match[2].trim();
      if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);
      process.env[match[1]]=value;
    }
  }
} catch(e) {if(e.code!=='ENOENT')throw e;}
