// Linux CPU clock for a Node QA process. Only the three stable Node-API declarations used here.
#define _POSIX_C_SOURCE 200809L
#include <time.h>
#include <stddef.h>
#include <stdint.h>
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef napi_value (*napi_callback)(napi_env,napi_callback_info);
extern int napi_create_function(napi_env,const char *,size_t,napi_callback,void *,napi_value *);
extern int napi_create_double(napi_env,double,napi_value *);
static napi_value ticks(napi_env env,napi_callback_info info){
    (void)info;
    struct timespec t;
    napi_value n=NULL;
    if(clock_gettime(CLOCK_THREAD_CPUTIME_ID,&t)!=0 ||
       napi_create_double(env,(double)t.tv_sec*1e9+(double)t.tv_nsec,&n)!=0)return NULL;
    return n;
}
napi_value napi_register_module_v1(napi_env env,napi_value exports){
    (void)exports;
    napi_value f=NULL;
    if(napi_create_function(env,"threadNs",8,ticks,NULL,&f)!=0)return NULL;
    return f;
}
