package art.windstars.realm;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Base64;

/** Only test generated documents, never real player data or Android storage. */
public final class RejectPrior implements FrameTransfer.Owner {
    static final String TICKET="d36f4b53-ef54-4662-8dc6-24f58d0fc832";
    static final String OLD="9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3";
    static final String SOURCE="34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145";
    String last;
    FrameTransfer.Payload saved;
    public boolean busy(){return false;}
    public void reply(String text){last=text;}
    public void complete(FrameTransfer.Payload v){saved=v;}
    static void check(boolean value){if(!value)throw new AssertionError("trace identity");}
    static void feed(String s,String id,boolean accepted){
        byte[] data=s.getBytes(StandardCharsets.UTF_8);
        RejectPrior host=new RejectPrior();
        FrameTransfer rx=new FrameTransfer();
        rx.onMessage("begin:"+TICKET+":"+data.length+":"+id,host);
        int count=0;
        for(int i=0;i<data.length;i+=FrameTransfer.BLOCK){
            check(("next:"+TICKET+":"+count).equals(host.last));
            byte[] chunk=Arrays.copyOfRange(data,i,Math.min(data.length,i+FrameTransfer.BLOCK));
            rx.onMessage("chunk:"+TICKET+":"+(count++)+":"+Base64.getEncoder().encodeToString(chunk),host);
        }
        check(rx.ticket()==null);
        if(accepted) check(host.saved!=null && Arrays.equals(host.saved.bytes,data));
        else check(host.saved==null&&("failed:"+TICKET).equals(host.last));
    }
    public static void main(String[] args)throws Exception{
        String s=new String(Files.readAllBytes(Paths.get(args[0])),StandardCharsets.UTF_8);
        String id=args[1];
        check(s.contains(SOURCE)&&s.contains("DryBank-876")&&s.contains("D876-A01"));
        feed(s,id,true);
        feed(s.replace(SOURCE,OLD),id,false);
        feed(s.replace("DryBank-876","CloudBrook-876"),id,false);
        feed(s.replace("D876-A01","C876-A01"),id,false);
        feed(s,TICKET,false);
        System.out.println("accepted current, rejected previous source, build, recorder, and wrong record id");
    }
}
