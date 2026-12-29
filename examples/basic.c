#include "mathstride.h"
#include <assert.h>
int main(void) {
    double x[]={1,2,3},y[]={5,7,9},out[5];
    assert(mt_summary(x,3,out,5)==1 && out[1]==2);
    assert(mt_fit(x,3,y,3,out,2)==1 && out[0]==2 && out[1]==3);
    assert(mt_multiply(x,3,y,3,1,3,1,out,1)==1 && out[0]==46);
    assert(mt_paired(x,3,y,3,1,out,2)==1 && out[0]==2 && out[1]>0.999999);
    assert(mt_errors(x,3,y,3,out,3)==1 && out[2]==5);
    double probabilities[]={0.75,0.5};
    assert(mt_quantiles(x,3,probabilities,2,out,5)==1);
    assert(out[0]==2.5 && out[1]==2);
    double w[]={1,0,1};
    assert(mt_weighted_fit(x,3,y,3,w,3,out,2)==1 && out[0]==2);
    assert(mt_weighted_errors(x,3,y,3,w,3,out,3)==1 && out[2]==5);
    double state[16]={0}, rolling[9], tmp[4];
    assert(mt_rolling(x,3,2,state,16,rolling,9)==1 && rolling[7]==2.5);
    assert(mt_mad(x,3,tmp,4,out,2)==1 && out[0]==2 && out[1]==1);
    double params[2], transformed[3];
    assert(mt_scaler(x,3,1,params,2)==1 && params[0]==2);
    assert(mt_transform(x,3,params,2,0,transformed,3)==1 && transformed[1]==0);
    double q[]={2.5}, prediction[1];
    assert(mt_interpolate(x,3,x,3,q,1,0,prediction,1)==1 && prediction[0]==2.5);
    double design[]={1,1,1,2,1,3}, beta[2];
    assert(mt_lstsq(design,6,y,3,2,1e-12,beta,2)==1);
    assert(beta[0]>2.99999999 && beta[0]<3.00000001);
    double calibration[10];
    assert(mt_calibrate(x,3,y,3,2,calibration,10)==1);
    assert(calibration[8]==9 && calibration[5]==0);
    double pair_a[]={1,4},pair_b[]={3,2},a_state[7],b_state[7],merged[7];
    assert(mt_cov_batch(pair_a,2,2,a_state,7)==1 && mt_cov_batch(pair_b,2,2,b_state,7)==1);
    assert(mt_cov_merge(a_state,7,b_state,7,2,merged,7)==1);
    assert(merged[0]==2.0 && merged[4]==-2.0 && merged[6]==2.0);
    return 0;
}
