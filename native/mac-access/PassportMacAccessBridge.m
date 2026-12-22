#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(PassportMacAccess, NSObject)
RCT_EXTERN_METHOD(present:(NSString *)locale
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
@end
