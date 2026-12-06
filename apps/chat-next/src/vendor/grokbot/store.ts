// Evera host contract replacing the upstream DeepSeek Harness-specific types.
export interface PetUsage { total:number|null }
export interface PetState {running:boolean;currentTool:string|null;step:number|null;turn:number|null;elapsedMs:number;turnCount:number;hasSession:boolean;lastUsage:PetUsage|null;statusLabel:string;failed:boolean}
export interface PetStateStore {subscribe(listener:()=>void):()=>void;getSnapshot():PetState;dispose():void}
