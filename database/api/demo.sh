#!/bin/bash
# API prototipinin nümayişi (server işə salındıqdan sonra): bash demo.sh
API=${API:-http://localhost:3000}
run() { echo "\$ $1"; eval "$1"; echo; echo; }
run "curl -s '$API/api/listings?region=Quba&guests=2'"
run "curl -s \"$API/api/listings?region=Quba'%20OR%20'1'='1\"   # SQL injection cəhdi → boş nəticə"
run "curl -s '$API/api/listings/5/price?check_in=2027-02-01&check_out=2027-02-04'"
run "curl -s -X POST -H 'X-User-Id: 10' -H 'Content-Type: application/json' -d '{\"listing_id\":3,\"check_in\":\"2027-03-01\",\"check_out\":\"2027-03-03\",\"guests\":2}' $API/api/bookings"
run "curl -s -X POST -H 'X-User-Id: 10' -H 'Content-Type: application/json' -d '{\"listing_id\":7,\"check_in\":\"2027-03-05\",\"check_out\":\"2027-03-07\",\"guests\":6}' $API/api/bookings   # BR-11"
run "curl -s -H 'X-User-Id: 10' $API/api/my-bookings   # RLS: yalnız Orxanın rezervasiyaları"
