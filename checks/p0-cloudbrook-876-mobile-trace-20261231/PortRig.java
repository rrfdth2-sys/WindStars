package art.windstars.realm;

import java.io.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;

public final class PortRig implements FrameTransfer.Owner {
    private boolean busy;
    private String last;
    private FrameTransfer.Payload complete;
    public boolean busy(){return busy;}
    public void reply(String s){last=s;}
    public void complete(FrameTransfer.Payload p){complete=p;}
    static void check(boolean ok){if(!ok)throw new AssertionError("transport contract");}
    static final String A="0d8eb4e4-f46d-4c87-943a-dea929bb89d4", B="05f2f1e7-60ec-41b9-a1ca-769446f23f74";
    static class Failing extends ByteArrayOutputStream {
        final int when;
        Failing(int n){when=n;}
        public void write(byte[] b)throws IOException{if(when==1)throw new IOException();super.write(b);}
        public void flush()throws IOException{if(when==2)throw new IOException();super.flush();}
        public void close()throws IOException{if(when==3)throw new IOException();super.close();}
    }
    static void io(FrameTransfer.Payload p)throws Exception{
        for(int i=0;i<4;i++){
            try{p.write(i==0?null:new Failing(i));throw new AssertionError("failed stream accepted");}
            catch(IOException expected){}
        }
        ByteArrayOutputStream out=new ByteArrayOutputStream();p.write(out);
        check(Arrays.equals(out.toByteArray(),p.bytes));
        check(p.title().equals("WindStars-Frame-"+p.id+".json"));
    }
    static void checks()throws Exception{
        FrameTransfer rx=new FrameTransfer();PortRig sink=new PortRig();
        String begin="begin:"+A+":1:"+B,data="chunk:"+A+":0:";
        for(String v:new String[]{"0","-1","0002","8388609","99999999","xyz"}){
            rx.onMessage("begin:"+A+":"+v+":"+B,sink);check(sink.last.equals("failed:"+A)&&rx.ticket()==null);
        }
        rx.onMessage("begin:"+A+":8:bad-id",sink);check(sink.last.equals("failed:"+A)&&rx.ticket()==null);
        sink.busy=true;rx.onMessage(begin,sink);check(sink.last.equals("busy:"+A));sink.busy=false;
        rx.onMessage(begin,sink);check(sink.last.equals("next:"+A+":0"));
        rx.onMessage(begin,sink);check(sink.last.equals("busy:"+A));
        rx.onMessage("cancel:"+B,sink);check(A.equals(rx.ticket()));
        rx.onMessage("cancel:"+A,sink);check(rx.ticket()==null);
        for(String v:new String[]{data+"AA==",data+"$$$$",data+"A","chunk:"+A+":9:AA==",null,"perf:anything"}){
            rx.onMessage(begin,sink);rx.onMessage(v,sink);check(sink.last.equals("failed:"+A)&&rx.ticket()==null&&sink.complete==null);
        }
        rx.onMessage("begin:"+A+":8388608:"+B,sink);check(A.equals(rx.ticket()));rx.abort(sink);
        check(sink.last.equals("failed:"+A)&&rx.ticket()==null);
        byte[] wrong="{\"schema\":\"windstars.full-world-perf.v2\"}".getBytes(StandardCharsets.UTF_8);
        rx.onMessage("begin:"+A+":"+wrong.length+":"+B,sink);
        rx.onMessage(data+Base64.getEncoder().encodeToString(wrong),sink);
        check(sink.last.equals("failed:"+A)&&sink.complete==null);
        rx.onMessage("begin:"+A+":24577:"+B,sink);
        String first=data+Base64.getEncoder().encodeToString(new byte[24576]);
        rx.onMessage(first,sink);check(sink.last.equals("next:"+A+":1"));rx.onMessage(first,sink);
        check(sink.last.equals("failed:"+A)&&rx.ticket()==null);
    }
    public static void main(String[] args)throws Exception{
        checks();
        if(args.length==0){System.out.println("contract-ok");return;}
        byte[] expected=Files.readAllBytes(Paths.get(args[0]));
        FrameTransfer rx=new FrameTransfer();PortRig sink=new PortRig();
        BufferedReader input=new BufferedReader(new InputStreamReader(System.in,StandardCharsets.US_ASCII));
        String line;
        while((line=input.readLine())!=null){
            sink.last=null;rx.onMessage(line,sink);
            if(sink.complete!=null){
                FrameTransfer.Payload p=sink.complete;
                check(Arrays.equals(p.bytes,expected));io(p);
                // Simulated picker states only. No Android provider or document is touched.
                System.out.println("picker:"+p.ticket);
                System.out.println("written:"+p.ticket);
                return;
            }
            check(sink.last!=null&&sink.last.startsWith("next:"));
            System.out.println(sink.last);
        }
        throw new AssertionError("incomplete");
    }
}
