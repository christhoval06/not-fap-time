#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(AppPinStore, NSObject)

RCT_EXTERN_METHOD(getPin:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(setPin:(nullable id)pin
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
