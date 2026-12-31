"""Execute exact Game dispatch, pause and result methods against fake platform services. No Android runtime."""
from prepare import sha,emit
from pathlib import Path
import sys,subprocess,json
assert __debug__
game,classes,ecj,root=map(Path,sys.argv[1:])
source=game.read_bytes()
assert sha(source)=='b34a643b6a508f75bcd9afff5cb87207b69557e309e2bcc6a868fcae13d713e4'
s=source.decode()
def cut(a,b):
 assert s.count(a)==1 and s.count(b)==1
 return s[s.index(a):s.index(b,s.index(a))]
pieces=[
 cut('    private static final int FRAME_EXPORT','    private static boolean validReport'),
 cut('    private void endDocument','    private void connectFrame'),
 cut('    private void frameResult','    // One way to request'),
 cut('    @Override protected void onPause','    @Override protected void onDestroy')]
base=r'''package art.windstars.realm;
import java.io.*;
import java.util.concurrent.*;
import java.util.*;
class Activity {protected void onPause(){} protected void onResume(){}}
public class CallbackRig extends Activity {
 static class android {static class os{
  static class Looper{static Object getMainLooper(){return null;}}
  static class Handler{Handler(Object l){} void removeCallbacks(Runnable r){} void postDelayed(Runnable r,int n){}}
 }}
 static class WebMessage{String s;WebMessage(String m){s=m;}}
 static class WebMessagePort{
  boolean closed;List<String> messages=new ArrayList<>();
  void postMessage(WebMessage m){check(!closed);messages.add(m.s);}
  void close(){closed=true;}
  String last(){return messages.get(messages.size()-1);}
 }
 static final String ROOT="https://appassets.androidplatform.net/";
 static class Uri{
  String scheme,authority;
  Uri(String s,String a){scheme=s;authority=a;}
  String getAuthority(){return authority;}String getScheme(){return scheme;}
 }
 static class Intent{
  static final String ACTION_CREATE_DOCUMENT="create",CATEGORY_OPENABLE="openable",EXTRA_TITLE="title";
  String action,category,type,title;Uri uri;
  Intent(String a){action=a;}
  Intent(Uri u){uri=u;}
  Intent addCategory(String c){category=c;return this;}
  Intent setType(String t){type=t;return this;}
  Intent putExtra(String key,String v){check(EXTRA_TITLE.equals(key));title=v;return this;}
  Uri getData(){return uri;}
 }
 static class View{
  String url=ROOT+"index.html";boolean paused,timers;
  String getUrl(){return url;}void onPause(){paused=true;} void onResume(){paused=false;}
  void pauseTimers(){timers=true;}void resumeTimers(){timers=false;}
 }
 final View game=new View();
 Object pending,selection;
 static final int RESULT_CANCELED=0,RESULT_OK=-1;
 final BlockingQueue<Runnable> queue=new LinkedBlockingQueue<>();
 void runOnUiThread(Runnable r){queue.add(r);}
 void drain()throws Exception{Runnable r=queue.poll(3,TimeUnit.SECONDS);check(r!=null);r.run();}
 static void check(boolean ok){if(!ok)throw new AssertionError();}
 boolean valid=true,throwPicker=false,throwStream=false;
 // Android JsonReader unavailable in this JVM. Deliberately stub the parser verdict alone.
 boolean validReport(FrameTransfer.Payload p){return valid;}
 Intent intent;
 void startActivityForResult(Intent i,int code){
  check(code==876); if(throwPicker)throw new IllegalStateException();
  intent=i;
 }
 CallbackRig getContentResolver(){return this;}
 ByteArrayOutputStream received;
 OutputStream openOutputStream(Uri u,String mode)throws IOException{
  check(mode.equals("wt"));if(throwStream)throw new IOException();
  received=new ByteArrayOutputStream();return received;
 }
'''
end=r'''
 final WebMessagePort p=new WebMessagePort();
 final FrameTransfer.Payload data=new FrameTransfer.Payload("test","ticket",new byte[]{1,2,3});
 CallbackRig(){trace=new FrameChannel(p);}
 void open()throws Exception{
  trace.complete(data);
  check(document==data&&p.messages.isEmpty());frameResult(RESULT_CANCELED,null);check(document==data&&p.messages.isEmpty());drain();
  check(intent!=null&&intent.action.equals("create")&&intent.category.equals("openable")&&
    intent.type.equals("application/json")&&intent.title.equals("WindStars-Frame-test.json"));
  check(p.last().equals("picker:ticket")&&trace.busy());
 }
 void end(String status){check(p.last().equals(status+":ticket")&&document==null&&documentOwner==null);}
 public static void main(String[] args)throws Exception{
  Intent uri=new Intent(new Uri("content","fixture"));
  CallbackRig a=new CallbackRig();
  a.open();a.onPause();check(a.p.last().equals("paused")&&a.game.timers&&a.paused);
  a.frameResult(RESULT_OK,uri);check(!a.p.messages.contains("written:ticket"));
  a.frameResult(RESULT_CANCELED,null);check(a.document==a.data&&!a.p.messages.contains("cancelled:ticket"));
  a.onResume();check(a.p.last().equals("resumed")&&!a.game.timers&&!a.paused);
  a.drain();a.end("written");check(Arrays.equals(a.data.bytes,a.received.toByteArray()));
  int n=a.p.messages.size();a.frameResult(RESULT_OK,uri);check(n==a.p.messages.size());
  CallbackRig b=new CallbackRig();b.open();b.frameResult(RESULT_CANCELED,null);b.end("cancelled");check(b.received==null);
  for(Intent bad:new Intent[]{null,new Intent(new Uri("file","external")),new Intent(new Uri("content",null)),new Intent(new Uri("content",""))}){
   CallbackRig c=new CallbackRig();c.open();c.frameResult(RESULT_OK,bad);c.end("failed");check(c.received==null);
  }
  CallbackRig d=new CallbackRig();d.open();d.throwStream=true;d.frameResult(RESULT_OK,uri);d.drain();d.end("failed");
  CallbackRig e=new CallbackRig();e.throwPicker=true;e.trace.complete(e.data);e.drain();e.end("failed");check(e.intent==null);
  CallbackRig f=new CallbackRig();f.valid=false;f.trace.complete(f.data);f.drain();f.end("failed");check(f.intent==null);
  CallbackRig g=new CallbackRig();g.trace.complete(g.data);g.onPause();g.drain();g.end("failed");check(g.intent==null);
  CallbackRig h=new CallbackRig();h.open();h.closeFrame();h.frameResult(RESULT_OK,uri);
  check(h.p.closed&&h.received==null&&h.document==null&&!h.p.messages.contains("written:ticket"));
  CallbackRig i=new CallbackRig();i.open();i.game.url="https://example.invalid/";i.frameResult(RESULT_OK,uri);
  check(i.received==null&&i.document==null&&!i.p.messages.contains("written:ticket"));
  CallbackRig j=new CallbackRig();j.selection=new Object();check(j.trace.busy());j.selection=null;j.pending=new Object();check(j.trace.busy());
  System.out.println("mock-callbacks-ok");
 }
}
'''
root.mkdir()
emit(root/'CallbackRig.java',(base+''.join(pieces)+end).encode())
subprocess.run(['java','-Xmx160m','-jar',ecj,'-1.8','-proc:none','-encoding','UTF-8','-classpath',classes,'-d',root,root/'CallbackRig.java'],check=True)
assert subprocess.check_output(['java','-Xmx64m','-cp',str(root)+':'+str(classes),'art.windstars.realm.CallbackRig'],text=True).strip()=='mock-callbacks-ok'
print(json.dumps(dict(scope='JVM with fake services. Android JsonReader, WebView and SAF NOT RUN.',
 slices=[sha(x.encode())for x in pieces],checks=['CREATE_DOCUMENT/openable/JSON/title','suspend and resume','no premature success','closed bytes','duplicate result','cancel','null result','file URI','missing authority','empty authority','result before picker ignored','second result while writing ignored','I/O error','picker error','negative parser verdict','pause during validation','replaced channel','other URL','other document busy']),indent=1))
