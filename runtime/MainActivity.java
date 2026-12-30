package dev.toki.generated;

import android.app.*;
import android.os.*;
import android.widget.*;
import android.view.*;
import android.content.*;
import android.net.Uri;
import android.graphics.*;
import org.json.*;
import java.util.*;
import java.io.*;

public class MainActivity extends Activity {
    JSONArray pages;
    int index;
    final Bundle state=new Bundle();
    LinearLayout body;
    TextView counter,message;
    EditText input;
    ImageView image;
    int ink;
    String scoreLabel;

    int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    String key(String name){return index+"."+name;}
    LinearLayout.LayoutParams size(){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.setMargins(0,dp(6),0,dp(6));return p;
    }
    TextView text(String value,int sp){
        TextView t=new TextView(this);
        t.setText(value);t.setTextSize(sp);t.setTextColor(ink);t.setGravity(Gravity.CENTER);
        if(sp>22)t.setTypeface(Typeface.DEFAULT_BOLD);
        body.addView(t,size());return t;
    }
    EditText field(String hint){
        EditText e=new EditText(this);e.setHint(hint);e.setSingleLine();
        e.setTextColor(ink);e.setHintTextColor(0xff777777);
        e.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(512)});
        body.addView(e,size());return e;
    }
    Button button(String label){
        Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setTextSize(18);
        b.setTextColor(0xff182216);b.setBackgroundColor(0xffb7ee78);b.setMinHeight(dp(52));
        body.addView(b,size());return b;
    }
    void tasks(String label){
        EditText e=field(label);
        final String k=key("tasks");
        if(!state.containsKey(k))state.putStringArrayList(k,new ArrayList<String>());
        final ArrayList<String> list=state.getStringArrayList(k);
        Button add=button("Add");
        LinearLayout rows=new LinearLayout(this);rows.setOrientation(LinearLayout.VERTICAL);body.addView(rows,size());
        add.setOnClickListener(v->{
            String task=e.getText().toString().trim();
            if(task.length()==0)return;
            if(list.size()>=100){e.setError("Up to 100 tasks");return;}
            list.add("0"+task);taskRow(rows,list,list.size()-1);e.setText("");
        });
        for(int j=0;j<list.size();j++)taskRow(rows,list,j);
    }
    void taskRow(LinearLayout rows,ArrayList<String> list,int i){
        LinearLayout row=new LinearLayout(this);rows.addView(row,size());
        CheckBox check=new CheckBox(this);check.setTextColor(ink);check.setTextSize(17);
        check.setText(list.get(i).substring(1));check.setChecked(list.get(i).startsWith("1"));
        row.addView(check,new LinearLayout.LayoutParams(0,-2,1));
        check.setOnCheckedChangeListener((b,on)->list.set(rows.indexOfChild(row),(on?"1":"0")+b.getText()));
        Button del=new Button(this);del.setText("×");del.setContentDescription("Remove "+check.getText());
        row.addView(del);del.setOnClickListener(v->{list.remove(rows.indexOfChild(row));rows.removeView(row);});
    }
    void action(String act,String arg){
        String k=key("score");
        if(act.equals("visit")){
            try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(arg)));}
            catch(ActivityNotFoundException e){message.setText("No browser available.");}
        }else if(act.equals("open")){
            for(int i=0;i<pages.length();i++)if(pages.optJSONObject(i).optString("title").equals(arg)){draw(i);return;}
        }else if(act.equals("show")){
            String val=input==null?"":input.getText().toString();
            message.setText(arg.replace("{input}",val));
        }else{
            long score=act.equals("reset")?0:state.getLong(k)+(act.equals("add")?1:-1)*Long.parseLong(arg);
            state.putLong(k,score);counter.setText(scoreLabel+"  "+score);
            if(image!=null){image.animate().cancel();image.setTranslationY(-dp(8));image.animate().translationY(0).setDuration(190).start();}
        }
    }
    void draw(int i){
        index=i;image=null;counter=null;input=null;
        JSONObject page=pages.optJSONObject(i);
        String theme=page.optString("theme");
        ink=theme.equals("ink")?0xfffafafa:0xff24251f;
        int bg=theme.equals("ink")?0xff20232a:theme.equals("sky")?0xffe1f1ff:theme.equals("peach")?0xffffebd6:theme.equals("lemon")?0xfffff6be:0xfffff9e9;
        ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(bg);
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        body=new LinearLayout(this);body.setPadding(dp(20),dp(24),dp(20),dp(24));body.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(body);setContentView(scroll);setTitle(page.optString("title"));
        if(page.has("art")){
            byte[] rgb=android.util.Base64.decode(page.optString("art"),android.util.Base64.DEFAULT);
            int[] pixels=new int[180*114];
            for(int j=0;j<pixels.length;j++)pixels[j]=Color.rgb(rgb[j*3]&255,rgb[j*3+1]&255,rgb[j*3+2]&255);
            image=new ImageView(this);image.setImageBitmap(Bitmap.createBitmap(pixels,180,114,Bitmap.Config.ARGB_8888));
            image.setAdjustViewBounds(true);image.setContentDescription(page.optString("title"));body.addView(image,size());
        }
        JSONArray parts=page.optJSONArray("parts");
        if(parts.length()==0)text(page.optString("title"),32);
        for(int j=0;j<parts.length();j++){
            JSONObject x=parts.optJSONObject(j);String v=x.optString("v");
            switch(x.optString("op")){
                case "title":text(v,32);break;
                case "text":text(v,18);break;
                case "note":text(v,14);break;
                case "list":for(String item:v.split(","))text("• "+item.trim(),17);break;
                case "input":input=field(v);break;
                case "tasks":tasks(v);break;
                case "score":scoreLabel=v;counter=text(v+"  "+state.getLong(key("score")),24);break;
                case "link":case "button":button(v).setOnClickListener(b->action(x.optString("action"),x.optString("arg")));break;
            }
        }
        message=text("",18);message.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
    }
    @Override protected void onSaveInstanceState(Bundle out){
        super.onSaveInstanceState(out);out.putInt("page",index);out.putBundle("data",state);
    }
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        try(InputStream in=getAssets().open("pages.json")){
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[8192];int n;
            while((n=in.read(buffer))>0)bytes.write(buffer,0,n);
            pages=new JSONArray(bytes.toString("UTF-8"));
            if(saved!=null&&saved.getBundle("data")!=null)state.putAll(saved.getBundle("data"));
            draw(saved==null?0:saved.getInt("page"));
        }catch(Exception ex){throw new IllegalStateException("Cannot load Toki pages",ex);}
    }
}
