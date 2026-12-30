// Toki desktop uses FLTK. The generated program owns its page data.
#include <FL/Fl.H>
#include <FL/Fl_Window.H>
#include <FL/Fl_Scroll.H>
#include <FL/Fl_Button.H>
#include <FL/Fl_Box.H>
#include <FL/Fl_Input.H>
#include <FL/Fl_Check_Button.H>
#include <FL/Fl_RGB_Image.H>
#include <FL/filename.H>
#include <string>
#include <vector>
#include <memory>
#include <iostream>
#include <cstdlib>
using std::string;
struct Part {string op,v,action,arg;};
struct Task {string label;bool done;};
struct Page {
  string name,theme;
  const unsigned char *art;
  std::vector<Part> parts;
  long long score=0;
  std::vector<Task> tasks;
};
std::vector<Page> pages();
class Studio {
  Fl_Window window{460,676,"Toki"};
  Fl_Scroll panel{0,0,460,676};
  std::vector<Page> all=pages();
  int index=0,y=0;
  bool pending=false;
  Fl_Color ink;
  Fl_Input *input=nullptr,*task=nullptr;
  Fl_Box *score=nullptr,*message=nullptr;
  string counter;
  std::unique_ptr<Fl_Image> image;
  Fl_Box* text(string s,int size=17,int height=42){
    auto *w=new Fl_Box(30,y,393,height);
    w->copy_label(s.c_str());w->labelsize(size);w->labelcolor(ink);
    if(size>=24)w->labelfont(FL_HELVETICA_BOLD);
    w->align(FL_ALIGN_CENTER|FL_ALIGN_INSIDE|FL_ALIGN_WRAP|FL_ALIGN_CLIP);
    y+=height+6;return w;
  }
  Fl_Button* button(string s,int i){
    auto* b=new Fl_Button(30,y,393,46);
    b->copy_label(s.c_str());b->labelsize(17);b->labelfont(FL_HELVETICA_BOLD);
    b->box(FL_FLAT_BOX);b->color(fl_rgb_color(183,238,120));
    b->selection_color(fl_rgb_color(255,190,115));b->user_data((void*)(intptr_t)i);
    b->callback([](Fl_Widget* w){static_cast<Studio*>(w->window()->user_data())->action(int((intptr_t)w->user_data()));});
    y+=56;return b;
  }
  Fl_Input* field(string hint){
    text(hint,15,26);auto *entry=new Fl_Input(30,y,393,42);entry->textsize(17);entry->maximum_size(512);y+=52;return entry;
  }
  void update(){score->copy_label((counter+"  "+std::to_string(all[index].score)).c_str());}
  void redraw(){
    pending=true;
    Fl::add_timeout(0,[](void *arg){static_cast<Studio*>(arg)->draw();},this);
  }
  void action(int id){
    if(pending)return;
    auto& p=all[index];
    if(id==-1){
      if(task&&*task->value()&&p.tasks.size()<100){p.tasks.push_back({task->value(),false});redraw();}
      return;
    }
    if(id<0){size_t n=-id-2;if(n<p.tasks.size())p.tasks.erase(p.tasks.begin()+n);redraw();return;}
    auto& x=p.parts.at(id);
    if(x.action=="open"){
      for(size_t n=0;n<all.size();n++)if(all[n].name==x.arg){index=n;redraw();break;}
    }else if(x.action=="visit"){
      char error[512];if(!fl_open_uri(x.arg.c_str(),error,sizeof(error)))message->copy_label("Cannot open link.");
    }else if(x.action=="show"){
      string s=x.arg,v=input?input->value():"";size_t pos=0;
      while((pos=s.find("{input}",pos))!=string::npos){
        s.replace(pos,7,v);pos+=v.size();if(s.size()>64000){s="Please use a shorter answer.";break;}
      }
      message->copy_label(s.c_str());
    }else{
      p.score=x.action=="reset"?0:p.score+(x.action=="take"?-1:1)*std::stoll(x.arg);
      update();
    }
  }
  void draw(){
    auto& p=all[index];
    panel.scroll_to(0,0);panel.clear();panel.begin();y=20;
    input=task=nullptr;score=nullptr;
    window.copy_label((p.name+"  ·  Toki").c_str());
    auto bg=p.theme=="sky"?0xe1f1ff:p.theme=="ink"?0x20232a:p.theme=="peach"?0xffebd6:p.theme=="lemon"?0xfff6be:0xfff9e9;
    window.color(fl_rgb_color(bg>>16,bg>>8,bg));
    ink=p.theme=="ink"?FL_WHITE:fl_rgb_color(34,37,29);
    if(p.art){
      Fl_RGB_Image raw(p.art,180,114,3);
      image.reset(raw.copy(396,251));auto* banner=text("",16,251);banner->image(image.get());
    }
    if(p.parts.empty())text(p.name,30,70);
    for(size_t i=0;i<p.parts.size();i++){
      auto& x=p.parts[i];
      if(x.op=="title")text(x.v,30,72);
      else if(x.op=="note")text(x.v,14);
      else if(x.op=="text"||x.op=="list")text(x.v,17,62);
      else if(x.op=="button"||x.op=="link")button(x.v,i);
      else if(x.op=="score"){score=text("",24);counter=x.v;update();}
      else if(x.op=="input")input=field(x.v);
      else if(x.op=="tasks"){
        task=field(x.v);button("Add",-1);
        for(int j=0;j<int(p.tasks.size());j++){
          auto* cb=new Fl_Check_Button(30,y,335,40);cb->copy_label(p.tasks[j].label.c_str());
          cb->labelcolor(ink);cb->value(p.tasks[j].done);
          cb->callback([](Fl_Widget* w,void* t){
            auto* self=static_cast<Studio*>(w->window()->user_data());
            auto& tasks=self->all[self->index].tasks;
            size_t n=(intptr_t)t;
            if(!self->pending && n<tasks.size())tasks[n].done=static_cast<Fl_Check_Button*>(w)->value();
          },(void*)(intptr_t)j);
          button("X",-j-2)->resize(380,y-56,42,40);
        }
      }
    }
    message=text("",17,54);text("Made with Toki and FLTK",13,25);
    panel.end();pending=false;window.redraw();
  }
public:
  int run(bool smoke){
    panel.end();window.end();window.user_data(this);panel.type(Fl_Scroll::VERTICAL);
    draw();if(!smoke)window.show();
    if(smoke){

      for(size_t i=0;i<all.size();i++){
        index=i;draw();
        for(size_t j=0;j<all[i].parts.size();j++){
          auto& x=all[i].parts[j];
          if(x.action=="add"||x.action=="take"){
            long long old=all[i].score;action(j);
            if(all[i].score!=old+(x.action=="add"?1:-1)*std::stoll(x.arg))return 2;
          }
          if(x.action=="show"){if(input)input->value("Toki");action(j);}
        }
      }
      return 0;
    }
    return Fl::run();
  }
};
int main(int argc,char** argv){Studio app;return app.run(argc==2&&string(argv[1])=="--smoke");}
