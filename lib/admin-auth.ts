export async function validAdmin(authorization: string | null, password?: string): Promise<boolean> {
 if (!password || password.length < 20 || !authorization?.startsWith('Basic ')) return false;
 let supplied: string;
 try { supplied = atob(authorization.slice(6)); } catch { return false; }
 const encoder = new TextEncoder();
 const [a,b] = await Promise.all([
  crypto.subtle.digest('SHA-256',encoder.encode(supplied)),
  crypto.subtle.digest('SHA-256',encoder.encode('admin:'+password))
 ]);
 const aa=new Uint8Array(a),bb=new Uint8Array(b);let difference=0;
 for(let i=0;i<aa.length;i++) difference|=aa[i]^bb[i];
 return difference===0;
}

