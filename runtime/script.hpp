// Toki native runtime. Source programs never pass through a JS engine at runtime.
#include <algorithm>
#include <charconv>
#include <cmath>
#include <cctype>
#include <functional>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>
namespace toki {
using std::string;
struct V;
using List=std::vector<V>;
struct V {
  string type="null",s;
  double d=0;
  std::shared_ptr<List> a;
  V()=default;
  V(double n):type("number"),d(n){}
  V(bool b):type("bool"),d(b){}
  V(string v):type("text"),s(std::move(v)){}
  V(List v):type("list"),a(std::make_shared<List>(std::move(v))){}
  explicit operator bool()const{return a||!s.empty()||d!=0;}
  bool operator==(const V& v)const{return type==v.type&&s==v.s&&d==v.d&&a==v.a;}
};
long long steps=5000000,units=2000000,depth=0;
string output;
void ensure(bool ok,int line,string why){
  if(!ok)throw std::runtime_error((line?"Line "+std::to_string(line)+" · ":"")+why);
}
void tick(){if(--steps<0)throw std::runtime_error("Step limit reached.");}
void spend(size_t size,int n){units-=static_cast<long long>(size);ensure(units>=0,n,"Program created too much data.");}
struct Frame {Frame(){ensure(++depth<=512,0,"Call depth exceeded.");}~Frame(){--depth;}};
V typed(V x,string kind,int n){ensure(x.type==kind,n,"Expected "+kind+".");return x;}
double numeric(const V& x,int n){ensure(x.type=="number",n,"Expected a number.");return x.d;}
V num(double x,int n){ensure(std::isfinite(x),n,"Number too large.");return V(x);}
long long count(const V& x,int n){
  double d=numeric(x,n);ensure(d>=0&&d<=9007199254740991.&&d==std::floor(d),n,"Expected a whole number.");return (long long)d;
}
V array(List a,int n){spend(a.size()+1,n);return V(std::move(a));}
const List& list(const V& x,int n){ensure(bool(x.a),n,"Expected a list.");return *x.a;}
List sequence(const V& x,int n){return list(x,n);}
V item(const List& p,int n){
  const auto& a=list(p[0],n);size_t i=count(p[1],n);
  ensure(i<a.size(),n,"Index outside list.");return a[i];
}
string scalar(const V& v,int n){
  if(v.type=="text")return v.s;
  if(v.type=="null")return "null";
  if(v.type=="bool")return v.d?"true":"false";
  ensure(!v.a,n,"Expected a scalar.");
  if(v.d==0)return "0";
  char buf[512];double mag=std::abs(v.d);
  auto r=std::to_chars(buf,buf+512,v.d,mag>=1e-6&&mag<1e21?std::chars_format::fixed:std::chars_format::scientific);
  string out(buf,r.ptr);
  auto pos=out.find("e-0");if(pos!=string::npos)out.erase(pos+2,1);
  return out;
}
V interpolate(const List& a,int n){
  string s;for(const auto& x:a){auto t=scalar(x,n);spend(t.size(),n);s+=t;}return V(s);
}
V binary(string op,const List& p,int n){
  const auto& x=p[0];const auto& y=p[1];
  if(op=="==")return V(x==y);
  if(op=="!=")return V(!(x==y));
  if(op=="+"&&x.type=="text"&&y.type=="text"){
    ensure(x.s.size()+y.s.size()<=65536,n,"Text too long.");return V(x.s+y.s);
  }
  double a=numeric(x,n),b=numeric(y,n);
  if(op=="+")return num(a+b,n);
  if(op=="-")return num(a-b,n);
  if(op=="*")return num(a*b,n);
  if(op=="/"||op=="%"){
    ensure(b!=0,n,"Cannot divide by zero.");
    return num(op=="/"?a/b:std::fmod(a,b),n);
  }
  if(op=="<")return V(a<b);
  if(op==">")return V(a>b);
  if(op=="<=")return V(a<=b);
  return V(a>=b);
}
void write(const string& s){ensure(output.size()+s.size()<=64000,0,"Output full.");output+=s;}
void show(const V& x,int level=0){
  ensure(level<512,0,"List nesting too deep.");
  if(!x.a){write(scalar(x,0));return;}
  write("[");bool first=true;
  for(const V& e:*x.a){if(!first)write(", ");first=false;show(e,level+1);}write("]");
}
void say(const List& args){bool first=true;for(const auto& x:args){if(!first)write(" ");first=false;show(x);}write("\n");}
void say(const V& x){say(List{x});}
void chart(const V& x,int n){
  const auto& a=list(x,n);
  ensure(!a.empty()&&a.size()<=80,n,"Chart needs 1 to 80 numbers.");
  double high=1;for(const auto& v:a)high=std::max(high,std::abs(numeric(v,n)));
  for(const auto& v:a){string bar;for(int i=0;i<std::round(std::abs(v.d)/high*30);i++)bar+="█";say(List{v,V(bar)});}
}
V call(string k,const List& p,int n){
  const V& x=p[0];const V& y=p.size()>1?p[1]:p[0];
  auto str=[n](const V& a)->const string&{ensure(a.type=="text",n,"Expected text.");return a.s;};
  auto start=[](unsigned char c){return (c&192)!=128;};
  if(k=="ask"){
    std::cerr<<str(x)<<" ";string s;ensure(bool(std::getline(std::cin,s)),n,"Input missing.");
    if(!s.empty()&&s.back()=='\r')s.pop_back();spend(s.size(),n);return V(s);
  }
  if(k=="text")return interpolate(p,n);
  if(k=="number"){
    if(x.type=="number")return x;
    string s=str(x);size_t used=0;double v=0;
    try{v=std::stod(s,&used);}catch(...){ensure(false,n,"Expected numeric text.");}
    ensure(s.find_first_not_of(" \r\n\t",used)==string::npos,n,"Expected numeric text.");return num(v,n);
  }
  if(k=="range"){
    auto size=count(x,n);ensure(size<=100000,n,"Range too large.");
    List a;for(int i=1;i<=size;i++)a.emplace_back(double(i));return array(std::move(a),n);
  }
  if(k=="len")return V(double(x.a?x.a->size():std::count_if(str(x).begin(),str(x).end(),start)));
  if(k=="upper"||k=="lower"){
    string s=str(x);spend(s.size(),n);
    for(char& c:s)if((unsigned char)c<128)c=k=="upper"?std::toupper(c):std::tolower(c);
    return V(s);
  }
  if(k=="split"){
    const string& s=str(x);const string& sep=str(y);List a;
    if(sep.empty()){
      for(size_t i=0;i<s.size();){size_t j=i+1;while(j<s.size()&&!start(s[j]))j++;a.emplace_back(s.substr(i,j-i));i=j;}
    }else{
      for(size_t i=0;;){size_t j=s.find(sep,i);a.emplace_back(s.substr(i,j-i));if(j==string::npos)break;i=j+sep.size();}
    }
    spend(s.size()+1,n);return V(std::move(a));
  }
  if(k=="contains"&&!x.a)return V(str(x).find(str(y))!=string::npos);
  if(k=="floor"||k=="ceil"||k=="round"||k=="sqrt"||k=="abs"){
    double v=numeric(x,n);
    if(k=="sqrt")return num(std::sqrt(v),n);
    if(k=="ceil")return num(std::ceil(v),n);
    if(k=="floor")return num(std::floor(v),n);
    if(k=="abs")return num(std::abs(v),n);
    return num(std::floor(v)+(v-std::floor(v)>=.5),n);
  }
  const auto& a=list(x,n);
  if(k=="set"||k=="union"||k=="difference"||k=="intersection"){
    List result;
    auto includes=[](const List& items,const V& value){
      for(const auto& item:items){tick();if(item==value)return true;}
      return false;
    };
    auto add=[&](const V& value){
      if(!includes(result,value)){spend(1,n);result.push_back(value);}
    };
    const auto& b=k=="set"?a:list(y,n);
    for(const auto& v:a){
      if(k=="set"||k=="union"||includes(b,v)==(k=="intersection"))add(v);
    }
    if(k=="union")for(const auto& v:b)add(v);
    return V(std::move(result));
  }
  if(k=="contains")return V(std::find(a.begin(),a.end(),y)!=a.end());
  if(k=="join"){
    const string& sep=str(y);string s;bool first=true;
    for(auto& e:a){if(!first){spend(sep.size(),n);s+=sep;}first=false;
      auto t=e.type=="null"?string():scalar(e,n);spend(t.size(),n);s+=t;}return V(s);
  }
  if(k=="sum"||k=="mean"||k=="min"||k=="max"){
    ensure(!a.empty()||k=="sum",n,"List is empty.");
    double d=(k=="min"||k=="max")?numeric(a[0],n):0;
    for(auto& e:a){double v=numeric(e,n);d=k=="min"?std::min(d,v):k=="max"?std::max(d,v):num(d+v,n).d;}
    return num(k=="mean"?d/a.size():d,n);
  }
  spend(a.size()+1,n);
  if(k=="take"||k=="drop"){
    auto mid=a.begin()+std::min<size_t>(a.size(),count(y,n));
    return V(k=="take"?List(a.begin(),mid):List(mid,a.end()));
  }
  List b;
  if(k=="unique"){
    for(auto& e:a)if(std::find(b.begin(),b.end(),e)==b.end())b.push_back(e);
    return V(std::move(b));
  }
  b=a;
  if(k=="reverse")std::reverse(b.begin(),b.end());
  else if(k=="append")b.push_back(y);
  else{
    for(auto& e:b)numeric(e,n);
    std::sort(b.begin(),b.end(),[](const V& l,const V& r){return l.d<r.d;});
    if(k=="median"){ensure(!b.empty(),n,"List is empty.");size_t i=b.size()/2;return b.size()%2?b[i]:V(b[i-1].d/2+b[i].d/2);}
  }
  return V(std::move(b));
}
}
