// Linux thread accounting plus a constant-work reference outside each tile.
// Minimal stable Node-API declarations, as in the pinned thread clock.
#define _GNU_SOURCE
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <sched.h>
#include <time.h>
#include <sys/resource.h>
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef napi_value (*napi_callback)(napi_env,napi_callback_info);
extern int napi_create_function(napi_env,const char*,size_t,napi_callback,void*,napi_value*);
extern int napi_get_cb_info(napi_env,napi_callback_info,size_t*,napi_value*,napi_value*,void**);
extern int napi_get_arraybuffer_info(napi_env,napi_value,void**,size_t*);
extern int napi_get_value_int32(napi_env,napi_value,int32_t*);
extern int napi_get_undefined(napi_env,napi_value*);
static double us(clockid_t c) {
 struct timespec t;
 if(clock_gettime(c,&t)) abort();
 return t.tv_sec*1e6+t.tv_nsec*.001;
}
static napi_value sample(napi_env env,napi_callback_info info) {
 size_t argc=2,length=0;
 napi_value args[2],out;
 int32_t k=0;
 void *address=NULL;
 if(napi_get_cb_info(env,info,&argc,args,NULL,NULL)||argc!=2||
    napi_get_arraybuffer_info(env,args[0],&address,&length)||length!=12*sizeof(double)||
    napi_get_value_int32(env,args[1],&k)||napi_get_undefined(env,&out)) abort();
 double *v=address;
 if(k>0) {
  printf("@@t %d\n",k);
  fflush(stdout);
 }
 if(k==0) {
  fflush(stdout);
  uint32_t x=2813;
  double w=us(CLOCK_MONOTONIC),a=us(CLOCK_THREAD_CPUTIME_ID);
  for(int i=0;i<60000;i++) x=x*1664525u+1013904223u;
  v[0]=us(CLOCK_THREAD_CPUTIME_ID)-a;
  v[1]=us(CLOCK_MONOTONIC)-w;
  v[2]=x;
 }
 struct rusage r;
 if(getrusage(RUSAGE_THREAD,&r))abort();
 v[3]=r.ru_utime.tv_sec*1e6+r.ru_utime.tv_usec;
 v[4]=r.ru_stime.tv_sec*1e6+r.ru_stime.tv_usec;
 v[5]=r.ru_minflt;
 v[6]=r.ru_majflt;
 v[7]=r.ru_nvcsw;
 v[8]=r.ru_nivcsw;
 v[9]=sched_getcpu();
 v[10]=us(CLOCK_THREAD_CPUTIME_ID);
 v[11]=us(CLOCK_MONOTONIC);
 if(k<0) {
  printf("@@t %d\n",k);
  fflush(stdout);
 }
 return out;
}
napi_value napi_register_module_v1(napi_env env,napi_value exports) {
 (void)exports;
 napi_value f;
 if(napi_create_function(env,"sample",6,sample,NULL,&f))abort();
 return f;
}
