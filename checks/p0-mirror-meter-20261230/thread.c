// Read only the calling thread's Linux CPU clock in microseconds.
// Tiny stable Node-API declarations avoid dependence on a particular V8 build.
#define _POSIX_C_SOURCE 200809L
#include <time.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef napi_value (*napi_callback)(napi_env, napi_callback_info);
extern int napi_create_function(napi_env,const char*,size_t,napi_callback,void*,napi_value*);
extern int napi_create_double(napi_env,double,napi_value*);
static napi_value now(napi_env env,napi_callback_info unused) {
 (void)unused;
 struct timespec t;
 napi_value v;
 if(clock_gettime(CLOCK_THREAD_CPUTIME_ID,&t) ||
    napi_create_double(env,t.tv_sec*1e6+t.tv_nsec*.001,&v)) abort();
 return v;
}
napi_value napi_register_module_v1(napi_env env,napi_value exports) {
 (void)exports;
 napi_value f;
 if(napi_create_function(env,"threadUs",8,now,NULL,&f)) abort();
 return f;
}
