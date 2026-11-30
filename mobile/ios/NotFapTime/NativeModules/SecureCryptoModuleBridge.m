#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(SecureCryptoModule, NSObject)

RCT_EXTERN_METHOD(getIdentity:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(hasGroupKey:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(createGroupKey:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(wrapGroupKey:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  recipientKeyId:(NSString *)recipientKeyId
                  recipientPublicKey:(NSString *)recipientPublicKey
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(unwrapGroupKey:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  ephemeralPublicKey:(NSString *)ephemeralPublicKey
                  wrappedKey:(NSString *)wrappedKey
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(encryptMessage:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  plaintext:(NSString *)plaintext
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(decryptMessage:(NSString *)groupId
                  keyVersion:(nonnull NSNumber *)keyVersion
                  payloadBase64:(NSString *)payloadBase64
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
