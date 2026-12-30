// Linux only. Minimal stable Node-API declarations for a measurement-only addon.
// No game bindings. Same-thread process time in microseconds, including system time.
#define _POSIX_C_SOURCE 200809L
#include <time.h>
#include <stddef.h>
typedef struct napi_env__* napi_env;
typedef struct napi_value__* napi_value;
typedef struct napi_callback_info__* napi_callback_info;
typedef napi_value (*callback)(napi_env,napi_callback_info);
extern int napi_create_double(napi_env,double,napi_value*);
extern int napi_create_function(napi_env,const char*,size_t,callback,void*,napi_value*);
static napi_value clock_us(napi_env env,napi_callback_info args){
 struct timespec t;
 napi_value out;
 if(clock_gettime(CLOCK_THREAD_CPUTIME_ID,&t))return NULL;
 if(napi_create_double(env,(double)t.tv_sec*1e6+(double)t.tv_nsec*.001,&out))return NULL;
 return out;
}
napi_value napi_register_module_v1(napi_env env,napi_value exports){
 napi_value fn;
 if(napi_create_function(env,"cpuUs",5,clock_us,NULL,&fn))return NULL;
 return fn;
}
